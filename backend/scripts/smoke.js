// Prueba de humo: recorre las funciones principales contra una API YA PUBLICADA
// y comprueba que los datos se guardan (cada escritura se vuelve a leer).
//
// Uso:  npm run smoke -- <url-de-la-api> [<url-del-frontend>]
// Ej.:  npm run smoke -- https://futstore-api.onrender.com https://futstore-two.vercel.app
//
// Deja un usuario de prueba "smoke_<número>" en la base; la publicación y el favorito que crea los elimina.
const [, , apiArg, origen] = process.argv

if (!apiArg) {
  console.error('Uso: npm run smoke -- <url-de-la-api> [<url-del-frontend>]')
  process.exit(1)
}
const base = apiArg.replace(/\/+$/, '').replace(/\/api$/, '') + '/api'
const clave = 'prueba-de-humo-123'
const usuario = `smoke_${Date.now()}`
const email = `${usuario}@prueba.cl`

let token = ''
let fallos = 0

// El primer acceso puede tardar si el servidor gratuito estaba "dormido"
const peticion = async (metodo, ruta, cuerpo, { esperar = 90_000, cabeceras = {} } = {}) => {
  const res = await fetch(base + ruta, {
    method: metodo,
    headers: {
      ...(cuerpo ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...cabeceras,
    },
    body: cuerpo ? JSON.stringify(cuerpo) : undefined,
    signal: AbortSignal.timeout(esperar),
  })
  const texto = await res.text()
  let json = null
  try {
    json = JSON.parse(texto)
  } catch {
    /* respuesta sin cuerpo (204) */
  }
  return { status: res.status, json, headers: res.headers }
}

const paso = async (nombre, fn) => {
  try {
    await fn()
    console.log(`  ✔ ${nombre}`)
  } catch (error) {
    fallos += 1
    console.log(`  ✘ ${nombre}\n      → ${error.message}`)
  }
}
const esperar = (condicion, mensaje) => {
  if (!condicion) throw new Error(mensaje)
}
const estado = (res, codigo) => esperar(res.status === codigo, `se esperaba ${codigo} y llegó ${res.status} ${JSON.stringify(res.json)}`)

;(async () => {
  console.log(`\nProbando ${base}\n`)
  let cartaId, ajenaId, propiaId

  await paso('El servidor responde y está conectado a la base de datos', async () => {
    const res = await peticion('GET', '/health')
    estado(res, 200)
    esperar(res.json.database === 'ok', 'la API no logra conectarse a la base de datos')
  })

  if (origen) {
    await paso(`CORS permite consultas desde ${origen}`, async () => {
      const res = await peticion('OPTIONS', '/posts', undefined, {
        cabeceras: { Origin: origen, 'Access-Control-Request-Method': 'POST', 'Access-Control-Request-Headers': 'authorization,content-type' },
      })
      const permitido = res.headers.get('access-control-allow-origin')
      esperar(permitido === origen || permitido === '*', `la API no permite ese origen (access-control-allow-origin: ${permitido}). Revisa CORS_ORIGIN`)
    })
  }

  await paso('Hay datos cargados (cartas destacadas de la portada)', async () => {
    const res = await peticion('GET', '/posts/featured')
    estado(res, 200)
    esperar(res.json.length > 0, 'no hay publicaciones: la base está vacía')
    ajenaId = res.json[0].id
  })

  await paso('Registro de un usuario nuevo (se guarda en la base)', async () => {
    estado(await peticion('POST', '/users', { username: usuario, email, password: clave }), 201)
  })

  await paso('Inicio de sesión devuelve un token', async () => {
    const res = await peticion('POST', '/login', { email, password: clave })
    estado(res, 200)
    token = res.json.token
    esperar(token, 'no llegó el token')
  })

  await paso('Rutas privadas rechazan peticiones sin token (401)', async () => {
    const guardado = token
    token = ''
    const res = await peticion('GET', '/posts')
    token = guardado
    estado(res, 401)
  })

  await paso('Galería y catálogo responden con datos', async () => {
    const posts = await peticion('GET', '/posts?limit=5')
    estado(posts, 200)
    esperar(posts.json.total > 0, 'la galería está vacía')
    const cartas = await peticion('GET', '/cards')
    estado(cartas, 200)
    cartaId = cartas.json[0].id
  })

  await paso('Detalle de una publicación', async () => {
    const res = await peticion('GET', `/posts/${ajenaId}`)
    estado(res, 200)
    esperar(res.json.card?.stats && res.json.seller?.username, 'faltan estadísticas o vendedor')
  })

  await paso('Crear publicación y verla en "Mis publicaciones" (persistencia)', async () => {
    const creada = await peticion('POST', '/posts', { card_id: cartaId, title: 'Publicación de prueba', price: 1234 })
    estado(creada, 201)
    propiaId = creada.json.id
    const mias = await peticion('GET', '/users/me/posts')
    esperar(mias.json.some((p) => p.id === propiaId), 'la publicación no aparece al volver a leer')
  })

  await paso('Editar la publicación y comprobar el cambio (persistencia)', async () => {
    estado(await peticion('PUT', `/posts/${propiaId}`, { price: 4321 }), 200)
    const detalle = await peticion('GET', `/posts/${propiaId}`)
    esperar(detalle.json.price === 4321, `el precio guardado es ${detalle.json.price}`)
  })

  await paso('Un usuario no puede editar publicaciones ajenas (403)', async () => {
    estado(await peticion('PUT', `/posts/${ajenaId}`, { price: 1 }), 403)
  })

  await paso('Guardar un favorito y verlo en "Mis favoritos" (persistencia)', async () => {
    estado(await peticion('POST', '/favorites', { post_id: ajenaId }), 201)
    const lista = await peticion('GET', '/favorites')
    esperar(lista.json.some((f) => f.post_id === ajenaId), 'el favorito no aparece al volver a leer')
  })

  await paso('Enviar un mensaje al vendedor', async () => {
    estado(await peticion('POST', `/posts/${ajenaId}/messages`, { body: 'Mensaje de la prueba de humo' }), 201)
  })

  await paso('Quitar el favorito y eliminar la publicación de prueba', async () => {
    estado(await peticion('DELETE', `/favorites/${ajenaId}`), 204)
    estado(await peticion('DELETE', `/posts/${propiaId}`), 204)
    estado(await peticion('GET', `/posts/${propiaId}`), 404)
  })

  console.log(fallos ? `\n✘ ${fallos} comprobación(es) fallaron.\n` : '\n✔ Todo funciona: la API y la base de datos guardan y devuelven los datos.\n')
  process.exit(fallos ? 1 : 0)
})().catch((error) => {
  console.error(`\nNo se pudo completar la prueba: ${error.message}\n`)
  process.exit(1)
})
