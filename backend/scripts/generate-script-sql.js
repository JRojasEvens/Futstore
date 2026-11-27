// Genera script.sql = schema.sql (tablas) + datos de ejemplo.
//
// Los datos (jugadores, usuarios y publicaciones) viven en UN solo lugar,
// frontend/src/mocks/data.js, y los usan tanto el modo demostración del frontend
// como la base de datos del backend. Así nunca quedan desfasados.
//
// Uso: npm run db:generate
const fs = require('fs')
const path = require('path')
const { pathToFileURL } = require('url')
const bcrypt = require('bcryptjs')

const RAIZ = path.join(__dirname, '..')
const FRONTEND = path.join(RAIZ, '..', 'frontend', 'src')
const CLAVE_EJEMPLO = '12345678' // contraseña de las cuentas de ejemplo
// Sal fija solo para estas cuentas de ejemplo: así regenerar el archivo siempre da el mismo resultado
const SAL_EJEMPLO = '$2b$10$FutStoreDemoSalt2026ab'

const q = (v) => (v === null || v === undefined ? 'NULL' : `'${String(v).replace(/'/g, "''")}'`)
const n = (v) => (v === null || v === undefined ? 'NULL' : Number(v))

const generar = async () => {
  const { buildSeed } = await import(pathToFileURL(path.join(FRONTEND, 'mocks', 'data.js')))
  const { RARITIES } = await import(pathToFileURL(path.join(FRONTEND, 'utils', 'constants.js')))
  const seed = buildSeed()
  const hash = bcrypt.hashSync(CLAVE_EJEMPLO, SAL_EJEMPLO)

  const cabecera = `-- FutStore · script de la base de datos (PostgreSQL)
--
-- ARCHIVO GENERADO: no lo edites a mano. Para cambiar los datos de ejemplo edita
-- frontend/src/mocks/data.js y ejecuta: npm run db:generate
--
-- Crea las tablas del diseño (docs/04-base-de-datos) y carga datos de ejemplo.
-- ¡Cuidado! Borra las tablas si ya existen, así que reinicia la base de datos.
--
-- Uso con psql:      createdb futstore && psql -d futstore -f script.sql
-- Uso sin psql:      npm run db:setup
--
-- Cuentas de ejemplo (contraseña de todas: ${CLAVE_EJEMPLO}):
--   ${seed.users.map((u) => u.email).join(' · ')}

`
  const schema = fs.readFileSync(path.join(RAIZ, 'schema.sql'), 'utf8')
    .replace(/^(--.*\n)+\n?/, '') // quita el comentario inicial del schema
    .trimEnd()

  const partes = []
  partes.push('INSERT INTO rarities (id, name, color) VALUES\n' + RARITIES.map((r) => `  (${r.id}, ${q(r.name)}, ${q(r.color)})`).join(',\n') + ';\n')
  partes.push('INSERT INTO users (id, username, email, password_hash, picture, created_at) VALUES\n' +
    seed.users.map((u) => `  (${u.id}, ${q(u.username)}, ${q(u.email)}, ${q(hash)}, ${q(u.picture)}, ${q(u.created_at)})`).join(',\n') + ';\n')
  partes.push('INSERT INTO cards (id, rarity_id, player_name, position, club, nation, overall, pace, shooting, passing, dribbling, defending, physical, image_url) VALUES\n' +
    seed.cards.map((c) => `  (${c.id}, ${c.rarity_id}, ${q(c.player_name)}, ${q(c.position)}, ${q(c.club)}, ${q(c.nation)}, ${n(c.overall)}, ${n(c.pace)}, ${n(c.shooting)}, ${n(c.passing)}, ${n(c.dribbling)}, ${n(c.defending)}, ${n(c.physical)}, ${q(c.image_url)})`).join(',\n') + ';\n')
  partes.push('INSERT INTO posts (id, seller_id, card_id, title, description, price, status, image_url, created_at) VALUES\n' +
    seed.posts.map((p) => `  (${p.id}, ${p.seller_id}, ${p.card_id}, ${q(p.title)}, ${q(p.description)}, ${n(p.price)}, ${q(p.status)}, '', ${q(p.created_at)})`).join(',\n') + ';\n')
  partes.push('INSERT INTO favorites (id, user_id, post_id) VALUES\n' + seed.favorites.map((f) => `  (${f.id}, ${f.user_id}, ${f.post_id})`).join(',\n') + ';\n')

  const contadores = `-- Sincroniza los contadores de los id automáticos con los datos cargados
${['users', 'rarities', 'cards', 'posts', 'favorites'].map((t) => `SELECT setval(pg_get_serial_sequence('${t}', 'id'), (SELECT MAX(id) FROM ${t}));`).join('\n')}
`

  const sql = `${cabecera}${schema}\n\n-- ---------- Datos de ejemplo ----------\n\n${partes.join('\n')}\n${contadores}`
  fs.writeFileSync(path.join(RAIZ, 'script.sql'), sql)
  console.log(`script.sql generado: ${seed.users.length} usuarios, ${seed.cards.length} cartas, ${seed.posts.length} publicaciones.`)
}

generar().catch((error) => {
  console.error('No se pudo generar script.sql:', error.message)
  process.exitCode = 1
})
