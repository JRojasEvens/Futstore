// Consultas a la base de datos (todas parametrizadas para evitar inyección SQL)
const bcrypt = require('bcryptjs')
const pool = require('./db')

// ---------- Utilidades ----------

const escaparLike = (texto) => texto.replace(/[\\%_]/g, '\\$&')
// Los filtros llegan de la URL: si vienen repetidos (?a=1&a=2) Express los entrega como arreglo
const texto = (valor) => (typeof valor === 'string' ? valor.trim() : '')
const aEntero = (valor) => (valor === undefined || valor === '' || !/^-?\d+$/.test(String(valor)) ? null : Number(valor))

// Fragmentos SQL compartidos por los listados de publicaciones
const CAMPOS_ITEM = `
  p.id, p.title, p.price, p.status, p.image_url,
  c.player_name, c.position, c.overall,
  r.name AS rarity_name, r.color AS rarity_color,
  u.id AS seller_id, u.username AS seller_username`
const DESDE_ITEM = `
  FROM posts p
  JOIN cards c ON c.id = p.card_id
  JOIN rarities r ON r.id = c.rarity_id
  JOIN users u ON u.id = p.seller_id`

const ORDENES = {
  recent: 'p.created_at DESC, p.id DESC',
  price_asc: 'p.price ASC, p.id ASC',
  price_desc: 'p.price DESC, p.id ASC',
  overall_desc: 'c.overall DESC, p.id ASC',
}

// ---------- Formato de las respuestas (según docs/05-contrato-api) ----------

const resumenCarta = (row) => ({
  player_name: row.player_name,
  position: row.position,
  overall: row.overall,
  rarity: { name: row.rarity_name, color: row.rarity_color },
})

const itemPublicacion = (row) => ({
  id: row.id,
  title: row.title,
  price: row.price,
  status: row.status,
  image_url: row.image_url,
  card: resumenCarta(row),
  seller: { id: row.seller_id, username: row.seller_username },
})

const cartaCompleta = (row) => ({
  id: row.card_id ?? row.id,
  player_name: row.player_name,
  position: row.position,
  club: row.club,
  nation: row.nation,
  overall: row.overall,
  rarity: { id: row.rarity_id, name: row.rarity_name, color: row.rarity_color },
  stats: {
    pace: row.pace,
    shooting: row.shooting,
    passing: row.passing,
    dribbling: row.dribbling,
    defending: row.defending,
    physical: row.physical,
  },
  image_url: row.card_image_url ?? row.image_url,
})

// ---------- Usuarios ----------

const buscarUsuarioPorId = async (id) => {
  const { rows } = await pool.query(
    'SELECT id, username, email, picture, created_at FROM users WHERE id = $1',
    [id],
  )
  return rows[0] ?? null
}

// Incluye password_hash: solo se usa para validar el login
const buscarUsuarioPorEmail = async (email) => {
  const { rows } = await pool.query('SELECT * FROM users WHERE email = LOWER($1)', [email.trim()])
  return rows[0] ?? null
}

const existeUsername = async (username, excluirId = 0) => {
  const { rows } = await pool.query(
    'SELECT 1 FROM users WHERE LOWER(username) = LOWER($1) AND id <> $2',
    [username.trim(), excluirId],
  )
  return rows.length > 0
}

const crearUsuario = async ({ username, email, password, picture }) => {
  const hash = await bcrypt.hash(password, 10)
  const { rows } = await pool.query(
    `INSERT INTO users (username, email, password_hash, picture)
     VALUES ($1, LOWER($2), $3, $4)
     RETURNING id, username, email, picture`,
    [username.trim(), email.trim(), hash, picture ?? ''],
  )
  return rows[0]
}

const verificarClave = (password, hash) => bcrypt.compare(password, hash)

const actualizarUsuario = async (id, { username, picture }) => {
  const { rows } = await pool.query(
    `UPDATE users
        SET username = COALESCE($2, username),
            picture  = COALESCE($3, picture)
      WHERE id = $1
      RETURNING id, username, email, picture`,
    [id, username === undefined ? null : username.trim(), picture ?? null],
  )
  return rows[0]
}

// ---------- Catálogo de cartas ----------

const obtenerCartas = async ({ search, rarity, position } = {}) => {
  const where = []
  const values = []
  if (texto(search)) {
    values.push(`%${escaparLike(texto(search))}%`)
    where.push(`c.player_name ILIKE $${values.length}`)
  }
  if (aEntero(rarity) !== null) {
    values.push(aEntero(rarity))
    where.push(`c.rarity_id = $${values.length}`)
  }
  if (texto(position)) {
    values.push(texto(position))
    where.push(`c.position = $${values.length}`)
  }
  const { rows } = await pool.query(
    `SELECT c.*, c.id AS card_id, c.image_url AS card_image_url,
            r.name AS rarity_name, r.color AS rarity_color
       FROM cards c JOIN rarities r ON r.id = c.rarity_id
       ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
      ORDER BY c.overall DESC, c.id ASC`,
    values,
  )
  return rows.map(cartaCompleta)
}

// ---------- Publicaciones ----------

// Galería con filtros, orden y paginación. Solo publicaciones disponibles.
const obtenerPublicaciones = async (usuarioId, filtros = {}) => {
  const page = Math.max(1, aEntero(filtros.page) ?? 1)
  const limit = Math.min(50, Math.max(1, aEntero(filtros.limit) ?? 12))
  const values = []
  const param = (valor) => {
    values.push(valor)
    return `$${values.length}`
  }

  const where = ["p.status = 'available'"]
  if (texto(filtros.search)) {
    const p = param(`%${escaparLike(texto(filtros.search))}%`)
    where.push(`(c.player_name ILIKE ${p} OR p.title ILIKE ${p})`)
  }
  if (aEntero(filtros.rarity) !== null) where.push(`c.rarity_id = ${param(aEntero(filtros.rarity))}`)
  if (texto(filtros.position)) where.push(`c.position = ${param(texto(filtros.position))}`)
  if (texto(filtros.club)) where.push(`c.club ILIKE ${param(`%${escaparLike(texto(filtros.club))}%`)}`)
  if (aEntero(filtros.min_overall) !== null) where.push(`c.overall >= ${param(aEntero(filtros.min_overall))}`)
  if (aEntero(filtros.max_overall) !== null) where.push(`c.overall <= ${param(aEntero(filtros.max_overall))}`)
  if (aEntero(filtros.min_price) !== null) where.push(`p.price >= ${param(aEntero(filtros.min_price))}`)
  if (aEntero(filtros.max_price) !== null) where.push(`p.price <= ${param(aEntero(filtros.max_price))}`)
  const condiciones = where.join(' AND ')

  const conteo = await pool.query(`SELECT COUNT(*) ${DESDE_ITEM} WHERE ${condiciones}`, values)

  const orden = ORDENES[texto(filtros.sort)] ?? ORDENES.recent // lista blanca: nunca se interpola texto del usuario
  const favorito = param(usuarioId)
  const { rows } = await pool.query(
    `SELECT ${CAMPOS_ITEM},
            EXISTS (SELECT 1 FROM favorites f WHERE f.post_id = p.id AND f.user_id = ${favorito}) AS is_favorite
       ${DESDE_ITEM}
      WHERE ${condiciones}
      ORDER BY ${orden}
      LIMIT ${param(limit)} OFFSET ${param((page - 1) * limit)}`,
    values,
  )

  return {
    total: Number(conteo.rows[0].count),
    page,
    limit,
    results: rows.map((row) => ({ ...itemPublicacion(row), is_favorite: row.is_favorite })),
  }
}

// Público: las cartas mejor valoradas para la página principal
const obtenerDestacadas = async () => {
  const { rows } = await pool.query(
    `SELECT ${CAMPOS_ITEM} ${DESDE_ITEM}
      WHERE p.status = 'available'
      ORDER BY c.overall DESC, p.id ASC
      LIMIT 8`,
  )
  return rows.map(itemPublicacion)
}

const obtenerPublicacion = async (id, usuarioId) => {
  const { rows } = await pool.query(
    `SELECT p.id, p.title, p.description, p.price, p.status, p.image_url, p.created_at,
            c.id AS card_id, c.player_name, c.position, c.club, c.nation, c.overall,
            c.pace, c.shooting, c.passing, c.dribbling, c.defending, c.physical,
            c.image_url AS card_image_url,
            r.id AS rarity_id, r.name AS rarity_name, r.color AS rarity_color,
            u.id AS seller_id, u.username AS seller_username, u.picture AS seller_picture,
            EXISTS (SELECT 1 FROM favorites f WHERE f.post_id = p.id AND f.user_id = $2) AS is_favorite
       FROM posts p
       JOIN cards c ON c.id = p.card_id
       JOIN rarities r ON r.id = c.rarity_id
       JOIN users u ON u.id = p.seller_id
      WHERE p.id = $1`,
    [id, usuarioId],
  )
  const row = rows[0]
  if (!row) return null
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    price: row.price,
    status: row.status,
    image_url: row.image_url,
    created_at: row.created_at,
    is_favorite: row.is_favorite,
    card: cartaCompleta({ ...row, image_url: row.card_image_url }),
    seller: { id: row.seller_id, username: row.seller_username, picture: row.seller_picture },
  }
}

// Datos mínimos de una publicación (para revisar que existe y de quién es)
const buscarPublicacionBasica = async (id) => {
  const { rows } = await pool.query('SELECT id, seller_id FROM posts WHERE id = $1', [id])
  return rows[0] ?? null
}

const existeCarta = async (id) => {
  const { rows } = await pool.query('SELECT 1 FROM cards WHERE id = $1', [id])
  return rows.length > 0
}

const crearPublicacion = async (vendedorId, { card_id, title, description, price, image_url }) => {
  const { rows } = await pool.query(
    `INSERT INTO posts (seller_id, card_id, title, description, price, image_url)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING id, card_id, seller_id, title, description, price, status, image_url, created_at`,
    [vendedorId, Number(card_id), title.trim(), description ?? '', Number(price), image_url ?? ''],
  )
  return rows[0]
}

const actualizarPublicacion = async (id, { title, description, price, status }) => {
  const { rows } = await pool.query(
    `UPDATE posts
        SET title       = COALESCE($2, title),
            description = COALESCE($3, description),
            price       = COALESCE($4, price),
            status      = COALESCE($5, status)
      WHERE id = $1
      RETURNING id, title, description, price, status`,
    [id, title === undefined ? null : title.trim(), description ?? null, price === undefined ? null : Number(price), status ?? null],
  )
  return rows[0]
}

const eliminarPublicacion = (id) => pool.query('DELETE FROM posts WHERE id = $1', [id])

const obtenerPublicacionesDeUsuario = async (usuarioId) => {
  const { rows } = await pool.query(
    `SELECT ${CAMPOS_ITEM} ${DESDE_ITEM}
      WHERE p.seller_id = $1
      ORDER BY p.created_at DESC, p.id DESC`,
    [usuarioId],
  )
  // Mis publicaciones no incluye al vendedor (siempre soy yo)
  return rows.map((row) => {
    const { seller: _vendedor, ...item } = itemPublicacion(row)
    return item
  })
}

// ---------- Favoritos ----------

const obtenerFavoritos = async (usuarioId) => {
  const { rows } = await pool.query(
    `SELECT ${CAMPOS_ITEM}
       ${DESDE_ITEM}
       JOIN favorites fv ON fv.post_id = p.id
      WHERE fv.user_id = $1
      ORDER BY fv.created_at DESC, fv.id DESC`,
    [usuarioId],
  )
  return rows.map((row) => {
    const { id, ...resto } = itemPublicacion(row)
    const { image_url, ...sinImagen } = resto
    return { post_id: id, ...sinImagen }
  })
}

// Devuelve null si ya era favorito
const agregarFavorito = async (usuarioId, postId) => {
  const { rows } = await pool.query(
    `INSERT INTO favorites (user_id, post_id) VALUES ($1, $2)
     ON CONFLICT (user_id, post_id) DO NOTHING
     RETURNING id, user_id, post_id`,
    [usuarioId, postId],
  )
  return rows[0] ?? null
}

const quitarFavorito = (usuarioId, postId) =>
  pool.query('DELETE FROM favorites WHERE user_id = $1 AND post_id = $2', [usuarioId, postId])

// ---------- Mensajes ----------

const crearMensaje = async (postId, remitenteId, body) => {
  const { rows } = await pool.query(
    `INSERT INTO messages (post_id, sender_id, body) VALUES ($1, $2, $3)
     RETURNING id, post_id, sender_id, body, created_at`,
    [postId, remitenteId, body.trim()],
  )
  return rows[0]
}

module.exports = {
  buscarUsuarioPorId,
  buscarUsuarioPorEmail,
  existeUsername,
  crearUsuario,
  verificarClave,
  actualizarUsuario,
  obtenerCartas,
  obtenerPublicaciones,
  obtenerDestacadas,
  obtenerPublicacion,
  buscarPublicacionBasica,
  existeCarta,
  crearPublicacion,
  actualizarPublicacion,
  eliminarPublicacion,
  obtenerPublicacionesDeUsuario,
  obtenerFavoritos,
  agregarFavorito,
  quitarFavorito,
  crearMensaje,
}
