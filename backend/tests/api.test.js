// Pruebas de la API REST con supertest contra una base de datos PostgreSQL real.
// Antes de cada prueba se recarga script.sql, por eso se usa una base aparte (futstore_test).
const jwt = require('jsonwebtoken')
const request = require('supertest')
const app = require('../app')
const config = require('../config')
const pool = require('../db')
const { ejecutarScript } = require('../scripts/setup-db')

const CLAVE = '12345678'
const bearer = (token) => ({ Authorization: `Bearer ${token}` })
const iniciarSesion = async (email) => (await request(app).post('/api/login').send({ email, password: CLAVE })).body.token

// Las pruebas calculan lo esperado desde la propia base de datos (no desde nombres fijos de jugadores),
// así siguen valiendo si se cambian los datos de ejemplo en frontend/src/mocks/data.js
const contar = async (sql, params = []) => (await pool.query(sql, params)).rows[0].n
const DISPONIBLES = "SELECT COUNT(*)::int AS n FROM posts WHERE status = 'available'"

let demo // id 1: publicaciones 13 y 14, favorito: publicación 2
let karla // id 2: vendedora de la publicación 1

beforeAll(async () => {
  // Seguridad: estas pruebas borran datos, nunca deben correr sobre la base real
  if (!/test/i.test(config.databaseUrl)) throw new Error('Las pruebas deben usar una base de datos de pruebas')
  await ejecutarScript()
  demo = await iniciarSesion('demo@futstore.cl')
  karla = await iniciarSesion('karla@futstore.cl')
})

beforeEach(ejecutarScript)
afterAll(() => pool.end())

describe('Datos de ejemplo (lo que asumen estas pruebas)', () => {
  it('cumplen la estructura esperada', async () => {
    const dueno = async (id) => contar('SELECT seller_id AS n FROM posts WHERE id = $1', [id])
    expect(await dueno(1)).toBe(2) // la publicación 1 es de karla_fut
    expect(await dueno(13)).toBe(1) // las publicaciones 13 y 14 son de demo
    expect(await dueno(14)).toBe(1)
    expect(await contar("SELECT COUNT(*)::int AS n FROM posts WHERE status = 'paused'")).toBeGreaterThan(0)
    expect(await contar('SELECT COUNT(*)::int AS n FROM favorites WHERE user_id = 1 AND post_id = 2')).toBe(1)
    expect(await contar(DISPONIBLES)).toBeGreaterThanOrEqual(12)
    expect(await contar('SELECT COUNT(*)::int AS n FROM users WHERE id IN (1, 2, 3)')).toBe(3)
  })
})

describe('Servidor', () => {
  it('GET /api/health responde 200 con la base de datos conectada', async () => {
    const res = await request(app).get('/api/health')
    expect(res.status).toBe(200)
    expect(res.body).toEqual({ status: 'ok', database: 'ok' })
  })

  it('una ruta inexistente responde 404 en JSON', async () => {
    const res = await request(app).get('/api/no-existe')
    expect(res.status).toBe(404)
    expect(res.body).toEqual({ error: 'Ruta no encontrada' })
  })

  it('un JSON mal formado responde 400', async () => {
    const res = await request(app).post('/api/login').set('Content-Type', 'application/json').send('{ "email": ')
    expect(res.status).toBe(400)
  })
})

describe('CORS', () => {
  it('permite consultas de otros orígenes', async () => {
    const res = await request(app).get('/api/posts/featured').set('Origin', 'https://futstore.vercel.app')
    expect(res.headers['access-control-allow-origin']).toBeDefined()
  })

  it('responde la petición previa (preflight) con los métodos permitidos', async () => {
    const res = await request(app)
      .options('/api/posts')
      .set('Origin', 'https://futstore.vercel.app')
      .set('Access-Control-Request-Method', 'POST')
      .set('Access-Control-Request-Headers', 'authorization,content-type')
    expect(res.status).toBe(204)
    expect(res.headers['access-control-allow-methods']).toMatch(/POST/)
    expect(res.headers['access-control-allow-headers']).toMatch(/authorization/i)
  })
})

describe('POST /api/users (registro)', () => {
  const nuevo = { username: 'nuevo_usuario', email: 'Nuevo@Mail.com', password: 'clave-segura-1' }

  it('201: crea el usuario y no devuelve la contraseña', async () => {
    const res = await request(app).post('/api/users').send(nuevo)
    expect(res.status).toBe(201)
    expect(res.body).toMatchObject({ username: 'nuevo_usuario', email: 'nuevo@mail.com', picture: '' })
    expect(res.body.id).toBeGreaterThan(3)
    expect(res.body).not.toHaveProperty('password')
    expect(res.body).not.toHaveProperty('password_hash')
  })

  it('guarda la contraseña encriptada', async () => {
    await request(app).post('/api/users').send(nuevo)
    const { rows } = await pool.query("SELECT password_hash FROM users WHERE email = 'nuevo@mail.com'")
    expect(rows[0].password_hash).not.toBe(nuevo.password)
    expect(rows[0].password_hash).toMatch(/^\$2[aby]\$/)
  })

  it.each([
    ['contraseña muy corta', { ...nuevo, password: '123' }],
    ['correo inválido', { ...nuevo, email: 'no-es-un-correo' }],
    ['usuario muy corto', { ...nuevo, username: 'ab' }],
    ['sin datos', {}],
  ])('400: %s', async (_caso, body) => {
    const res = await request(app).post('/api/users').send(body)
    expect(res.status).toBe(400)
    expect(res.body.error).toEqual(expect.any(String))
  })

  it('409: correo ya registrado (sin distinguir mayúsculas)', async () => {
    const res = await request(app).post('/api/users').send({ ...nuevo, email: 'DEMO@futstore.cl' })
    expect(res.status).toBe(409)
    expect(res.body.error).toBe('El correo ya está registrado')
  })

  it('409: nombre de usuario ya existente', async () => {
    const res = await request(app).post('/api/users').send({ ...nuevo, username: 'DEMO' })
    expect(res.status).toBe(409)
    expect(res.body.error).toBe('El nombre de usuario ya existe')
  })
})

describe('POST /api/login', () => {
  it('200: devuelve un token JWT válido y el usuario', async () => {
    const res = await request(app).post('/api/login').send({ email: 'demo@futstore.cl', password: CLAVE })
    expect(res.status).toBe(200)
    expect(res.body.user).toEqual({ id: 1, username: 'demo', email: 'demo@futstore.cl', picture: '' })
    const payload = jwt.verify(res.body.token, config.jwtSecret)
    expect(payload.id).toBe(1)
    expect(payload.exp).toBeGreaterThan(payload.iat)
  })

  it('401: contraseña incorrecta', async () => {
    const res = await request(app).post('/api/login').send({ email: 'demo@futstore.cl', password: 'incorrecta' })
    expect(res.status).toBe(401)
    expect(res.body.error).toBe('Correo o contraseña incorrectos')
  })

  it('401: correo que no existe (mismo mensaje, no revela si la cuenta existe)', async () => {
    const res = await request(app).post('/api/login').send({ email: 'nadie@futstore.cl', password: CLAVE })
    expect(res.status).toBe(401)
    expect(res.body.error).toBe('Correo o contraseña incorrectos')
  })

  it('400: faltan datos', async () => {
    const res = await request(app).post('/api/login').send({ email: 'demo@futstore.cl' })
    expect(res.status).toBe(400)
  })
})

describe('Middleware de autenticación (JWT)', () => {
  it('401: sin token', async () => {
    const res = await request(app).get('/api/posts')
    expect(res.status).toBe(401)
    expect(res.body.error).toBe('Token no proporcionado')
  })

  it('401: token que no es JWT', async () => {
    const res = await request(app).get('/api/posts').set(bearer('esto-no-es-un-token'))
    expect(res.status).toBe(401)
  })

  it('401: token firmado con otra clave', async () => {
    const falso = jwt.sign({ id: 1 }, 'otra-clave')
    const res = await request(app).get('/api/posts').set(bearer(falso))
    expect(res.status).toBe(401)
  })

  it('401: token vencido', async () => {
    const vencido = jwt.sign({ id: 1 }, config.jwtSecret, { expiresIn: -10 })
    const res = await request(app).get('/api/posts').set(bearer(vencido))
    expect(res.status).toBe(401)
    expect(res.body.error).toBe('Token inválido o expirado')
  })

  it('401: token válido de un usuario que ya no existe', async () => {
    await pool.query('DELETE FROM users WHERE id = 3')
    const token = jwt.sign({ id: 3 }, config.jwtSecret)
    const res = await request(app).get('/api/posts').set(bearer(token))
    expect(res.status).toBe(401)
  })

  it('200: token válido', async () => {
    const res = await request(app).get('/api/posts').set(bearer(demo))
    expect(res.status).toBe(200)
  })

  it('las rutas privadas exigen token', async () => {
    const rutas = ['/api/cards', '/api/favorites', '/api/users/me', '/api/users/me/posts', '/api/posts/1']
    for (const ruta of rutas) {
      expect((await request(app).get(ruta)).status).toBe(401)
    }
  })
})

describe('GET /api/posts/featured (pública)', () => {
  it('200 sin token: hasta 8 cartas, de mayor a menor valoración', async () => {
    const res = await request(app).get('/api/posts/featured')
    expect(res.status).toBe(200)
    expect(res.body).toHaveLength(8)
    const valoraciones = res.body.map((p) => p.card.overall)
    expect(valoraciones).toEqual([...valoraciones].sort((a, b) => b - a))
    expect(res.body[0]).toMatchObject({ id: expect.any(Number), price: expect.any(Number), seller: { username: expect.any(String) } })
  })
})

describe('GET /api/posts (galería)', () => {
  it('devuelve total, página y resultados con la forma del contrato', async () => {
    const res = await request(app).get('/api/posts').set(bearer(demo))
    expect(res.status).toBe(200)
    const disponibles = await contar(DISPONIBLES)
    expect(res.body).toMatchObject({ total: disponibles, page: 1, limit: 12 })
    expect(res.body.results).toHaveLength(Math.min(12, disponibles))
    expect(res.body.results[0]).toMatchObject({
      id: expect.any(Number),
      title: expect.any(String),
      price: expect.any(Number),
      status: 'available',
      is_favorite: expect.any(Boolean),
      card: { player_name: expect.any(String), position: expect.any(String), overall: expect.any(Number), rarity: { name: expect.any(String), color: expect.any(String) } },
      seller: { id: expect.any(Number), username: expect.any(String) },
    })
  })

  it('no muestra las publicaciones pausadas', async () => {
    const res = await request(app).get('/api/posts?limit=50').set(bearer(demo))
    const pausadas = (await pool.query("SELECT id FROM posts WHERE status <> 'available'")).rows.map((r) => r.id)
    expect(pausadas.length).toBeGreaterThan(0)
    expect(res.body.results.every((p) => p.status === 'available')).toBe(true)
    expect(res.body.results.some((p) => pausadas.includes(p.id))).toBe(false)
  })

  it('filtra por rareza', async () => {
    const { rows } = await pool.query(
      `SELECT r.id, r.name, COUNT(*)::int AS n
         FROM posts p JOIN cards c ON c.id = p.card_id JOIN rarities r ON r.id = c.rarity_id
        WHERE p.status = 'available' GROUP BY r.id, r.name ORDER BY n DESC, r.id LIMIT 1`,
    )
    const { id, name, n } = rows[0]
    const res = await request(app).get(`/api/posts?rarity=${id}&limit=50`).set(bearer(demo))
    expect(res.body.total).toBe(n)
    expect(res.body.results.every((p) => p.card.rarity.name === name)).toBe(true)
  })

  it('filtra por jugador, posición, club, valoración y precio', async () => {
    const get = async (q) => (await request(app).get(`/api/posts?${q}`).set(bearer(demo))).body
    const { rows: [ej] } = await pool.query(
      `SELECT c.player_name, c.position, c.club FROM posts p JOIN cards c ON c.id = p.card_id
        WHERE p.status = 'available' ORDER BY p.id LIMIT 1`,
    )
    const porNombre = await get(`search=${encodeURIComponent(ej.player_name)}`)
    expect(porNombre.total).toBeGreaterThanOrEqual(1)
    expect(porNombre.results.some((p) => p.card.player_name === ej.player_name)).toBe(true)
    const desdeSql = (condicion, valor) =>
      contar(`SELECT COUNT(*)::int AS n FROM posts p JOIN cards c ON c.id = p.card_id WHERE p.status = 'available' AND ${condicion}`, [valor])
    expect((await get(`position=${ej.position}`)).total).toBe(await desdeSql('c.position = $1', ej.position))
    expect((await get(`club=${encodeURIComponent(ej.club)}`)).total).toBe(await desdeSql('c.club ILIKE $1', `%${ej.club}%`))
    expect((await get('min_overall=90')).results.every((p) => p.card.overall >= 90)).toBe(true)
    expect((await get('min_price=5000&max_price=20000')).results.every((p) => p.price >= 5000 && p.price <= 20000)).toBe(true)
  })

  it('ordena por precio', async () => {
    const res = await request(app).get('/api/posts?sort=price_asc&limit=50').set(bearer(demo))
    const precios = res.body.results.map((p) => p.price)
    expect(precios).toEqual([...precios].sort((a, b) => a - b))
  })

  it('pagina los resultados', async () => {
    const total = await contar(DISPONIBLES)
    const res = await request(app).get('/api/posts?limit=5&page=2').set(bearer(demo))
    expect(res.body).toMatchObject({ page: 2, limit: 5, total })
    expect(res.body.results).toHaveLength(Math.max(0, Math.min(5, total - 5)))
  })

  it('marca is_favorite según el usuario que consulta', async () => {
    const paraDemo = await request(app).get('/api/posts?limit=50').set(bearer(demo))
    const paraKarla = await request(app).get('/api/posts?limit=50').set(bearer(karla))
    expect(paraDemo.body.results.find((p) => p.id === 2).is_favorite).toBe(true)
    expect(paraKarla.body.results.find((p) => p.id === 2).is_favorite).toBe(false)
  })

  it('no falla si un filtro llega repetido en la URL', async () => {
    const res = await request(app).get('/api/posts?search=a&search=b&position=DC&position=POR&sort=x&sort=y').set(bearer(demo))
    expect(res.status).toBe(200)
    const cartas = await request(app).get('/api/cards?search=a&search=b&position=DC&position=POR').set(bearer(demo))
    expect(cartas.status).toBe(200)
  })

  it('ignora intentos de inyección SQL en los filtros', async () => {
    const antes = await contar('SELECT COUNT(*)::int AS n FROM posts')
    const ataque = encodeURIComponent("'; DROP TABLE posts; --")
    const res = await request(app).get(`/api/posts?search=${ataque}&sort=${ataque}`).set(bearer(demo))
    expect(res.status).toBe(200)
    expect(res.body.total).toBe(0)
    expect(await contar('SELECT COUNT(*)::int AS n FROM posts')).toBe(antes)
  })
})

describe('GET /api/posts/:id (detalle)', () => {
  it('200: incluye estadísticas, descripción y vendedor', async () => {
    const { rows: [esperado] } = await pool.query(
      `SELECT c.player_name, c.club, c.nation, r.id AS rarity_id, r.name AS rarity_name, u.id AS seller_id, u.username
         FROM posts p JOIN cards c ON c.id = p.card_id JOIN rarities r ON r.id = c.rarity_id JOIN users u ON u.id = p.seller_id
        WHERE p.id = 1`,
    )
    const res = await request(app).get('/api/posts/1').set(bearer(demo))
    expect(res.status).toBe(200)
    expect(res.body).toMatchObject({
      id: 1,
      description: expect.any(String),
      is_favorite: false,
      card: { player_name: esperado.player_name, club: esperado.club, nation: esperado.nation, rarity: { id: esperado.rarity_id, name: esperado.rarity_name } },
      seller: { id: esperado.seller_id, username: esperado.username },
    })
    expect(Object.keys(res.body.card.stats).sort()).toEqual(['defending', 'dribbling', 'pace', 'passing', 'physical', 'shooting'])
  })

  it('404: la publicación no existe', async () => {
    const res = await request(app).get('/api/posts/9999').set(bearer(demo))
    expect(res.status).toBe(404)
    expect(res.body.error).toBe('Publicación no encontrada')
  })

  it('400: el identificador no es un número', async () => {
    const res = await request(app).get('/api/posts/abc').set(bearer(demo))
    expect(res.status).toBe(400)
  })
})

describe('POST /api/posts (crear publicación)', () => {
  const valida = { card_id: 4, title: 'Portero confiable', description: 'Poco uso', price: 7000 }

  it('201: crea la publicación a nombre del usuario del token', async () => {
    const res = await request(app).post('/api/posts').set(bearer(demo)).send(valida)
    expect(res.status).toBe(201)
    expect(res.body).toMatchObject({ card_id: 4, seller_id: 1, title: 'Portero confiable', price: 7000, status: 'available' })

    const mias = await request(app).get('/api/users/me/posts').set(bearer(demo))
    expect(mias.body.map((p) => p.id)).toContain(res.body.id)
  })

  it('401: sin token', async () => {
    expect((await request(app).post('/api/posts').send(valida)).status).toBe(401)
  })

  it.each([
    ['precio en cero', { ...valida, price: 0 }],
    ['precio decimal', { ...valida, price: 10.5 }],
    ['precio como texto no numérico', { ...valida, price: 'caro' }],
    ['título vacío', { ...valida, title: '  ' }],
    ['sin carta', { ...valida, card_id: undefined }],
  ])('400: %s', async (_caso, body) => {
    const res = await request(app).post('/api/posts').set(bearer(demo)).send(body)
    expect(res.status).toBe(400)
  })

  it('400: la carta no existe en el catálogo', async () => {
    const res = await request(app).post('/api/posts').set(bearer(demo)).send({ ...valida, card_id: 9999 })
    expect(res.status).toBe(400)
    expect(res.body.error).toBe('La carta seleccionada no existe')
  })
})

describe('PUT y DELETE /api/posts/:id (autorización)', () => {
  it('200: el vendedor edita su publicación', async () => {
    const res = await request(app).put('/api/posts/13').set(bearer(demo)).send({ price: 4000, status: 'paused' })
    expect(res.status).toBe(200)
    expect(res.body).toMatchObject({ id: 13, price: 4000, status: 'paused' })
  })

  it('403: otro usuario no puede editarla', async () => {
    const antes = await contar('SELECT price AS n FROM posts WHERE id = 1')
    const res = await request(app).put('/api/posts/1').set(bearer(demo)).send({ price: 1 })
    expect(res.status).toBe(403)
    expect(await contar('SELECT price AS n FROM posts WHERE id = 1')).toBe(antes)
  })

  it('403: otro usuario no puede eliminarla', async () => {
    const res = await request(app).delete('/api/posts/1').set(bearer(demo))
    expect(res.status).toBe(403)
  })

  it('404: editar una publicación que no existe', async () => {
    expect((await request(app).put('/api/posts/9999').set(bearer(demo)).send({ price: 10 })).status).toBe(404)
  })

  it('400: estado inválido o cuerpo vacío', async () => {
    expect((await request(app).put('/api/posts/13').set(bearer(demo)).send({ status: 'regalada' })).status).toBe(400)
    expect((await request(app).put('/api/posts/13').set(bearer(demo)).send({})).status).toBe(400)
  })

  it('204: el vendedor la elimina y luego ya no existe', async () => {
    const res = await request(app).delete('/api/posts/13').set(bearer(demo))
    expect(res.status).toBe(204)
    expect((await request(app).get('/api/posts/13').set(bearer(demo))).status).toBe(404)
  })
})

describe('Favoritos', () => {
  it('GET /api/favorites lista los favoritos del usuario', async () => {
    const res = await request(app).get('/api/favorites').set(bearer(demo))
    expect(res.status).toBe(200)
    expect(res.body).toHaveLength(1)
    expect(res.body[0]).toMatchObject({ post_id: 2, title: expect.any(String), seller: { username: expect.any(String) } })
  })

  it('POST 201 → duplicado 409 → DELETE 204', async () => {
    const creado = await request(app).post('/api/favorites').set(bearer(demo)).send({ post_id: 3 })
    expect(creado.status).toBe(201)
    expect(creado.body).toMatchObject({ user_id: 1, post_id: 3 })

    const repetido = await request(app).post('/api/favorites').set(bearer(demo)).send({ post_id: 3 })
    expect(repetido.status).toBe(409)

    const quitado = await request(app).delete('/api/favorites/3').set(bearer(demo))
    expect(quitado.status).toBe(204)
    const lista = await request(app).get('/api/favorites').set(bearer(demo))
    expect(lista.body.map((f) => f.post_id)).not.toContain(3)
  })

  it('404: la publicación no existe', async () => {
    expect((await request(app).post('/api/favorites').set(bearer(demo)).send({ post_id: 9999 })).status).toBe(404)
  })

  it('400: falta post_id', async () => {
    expect((await request(app).post('/api/favorites').set(bearer(demo)).send({})).status).toBe(400)
  })

  it('cada usuario ve solo sus propios favoritos', async () => {
    const res = await request(app).get('/api/favorites').set(bearer(karla))
    expect(res.body).toEqual([])
  })
})

describe('POST /api/posts/:id/messages', () => {
  it('201: el comprador escribe al vendedor', async () => {
    const res = await request(app).post('/api/posts/1/messages').set(bearer(demo)).send({ body: 'Hola, ¿sigue disponible?' })
    expect(res.status).toBe(201)
    expect(res.body).toMatchObject({ post_id: 1, sender_id: 1, body: 'Hola, ¿sigue disponible?' })
  })

  it('400: no puede escribirse a sí mismo', async () => {
    const res = await request(app).post('/api/posts/13/messages').set(bearer(demo)).send({ body: 'hola' })
    expect(res.status).toBe(400)
    expect(res.body.error).toBe('No puedes enviarte mensajes a ti mismo')
  })

  it('400: mensaje vacío', async () => {
    expect((await request(app).post('/api/posts/1/messages').set(bearer(demo)).send({ body: '   ' })).status).toBe(400)
  })

  it('404: la publicación no existe', async () => {
    expect((await request(app).post('/api/posts/9999/messages').set(bearer(demo)).send({ body: 'hola' })).status).toBe(404)
  })
})

describe('Perfil y catálogo', () => {
  it('GET /api/users/me devuelve el usuario del token', async () => {
    const res = await request(app).get('/api/users/me').set(bearer(demo))
    expect(res.status).toBe(200)
    expect(res.body).toMatchObject({ id: 1, username: 'demo', email: 'demo@futstore.cl' })
    expect(res.body).not.toHaveProperty('password_hash')
  })

  it('PUT /api/users/me actualiza nombre y foto', async () => {
    const res = await request(app).put('/api/users/me').set(bearer(demo)).send({ username: 'demo_pro', picture: 'https://ejemplo.com/foto.png' })
    expect(res.status).toBe(200)
    expect(res.body).toMatchObject({ id: 1, username: 'demo_pro', picture: 'https://ejemplo.com/foto.png' })
  })

  it('PUT /api/users/me responde 409 si el nombre ya lo usa otro', async () => {
    expect((await request(app).put('/api/users/me').set(bearer(demo)).send({ username: 'karla_fut' })).status).toBe(409)
  })

  it('GET /api/users/me/posts lista solo mis publicaciones', async () => {
    const res = await request(app).get('/api/users/me/posts').set(bearer(demo))
    expect(res.body.map((p) => p.id).sort()).toEqual([13, 14])
    expect(res.body[0]).not.toHaveProperty('seller')
  })

  it('GET /api/cards devuelve el catálogo y permite buscar', async () => {
    const todas = await request(app).get('/api/cards').set(bearer(demo))
    expect(todas.status).toBe(200)
    expect(todas.body).toHaveLength(await contar('SELECT COUNT(*)::int AS n FROM cards'))
    const { rows: [carta] } = await pool.query(
      'SELECT c.*, r.name AS rarity_name FROM cards c JOIN rarities r ON r.id = c.rarity_id ORDER BY c.id LIMIT 1',
    )
    const busqueda = await request(app).get(`/api/cards?search=${encodeURIComponent(carta.player_name)}`).set(bearer(demo))
    const encontrada = busqueda.body.find((c) => c.id === carta.id)
    expect(encontrada).toMatchObject({
      player_name: carta.player_name,
      rarity: { name: carta.rarity_name },
      stats: { pace: carta.pace, shooting: carta.shooting, passing: carta.passing, dribbling: carta.dribbling, defending: carta.defending, physical: carta.physical },
    })
  })
})
