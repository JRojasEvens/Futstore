// Muestra qué hay guardado en la base de datos a la que apunta DATABASE_URL.
// Sirve para confirmar que la base ONLINE (Neon, Render...) recibe y guarda los datos.
//
// Uso:  DATABASE_URL="postgresql://..." DB_SSL=true JWT_SECRET=x npm run db:check
const pool = require('../db')
const config = require('../config')

const TABLAS = ['users', 'rarities', 'cards', 'posts', 'favorites', 'messages']

const servidor = () => {
  try {
    const url = new URL(config.databaseUrl)
    return `${url.hostname}${url.pathname}`
  } catch {
    return process.env.PGHOST || 'configuración PG* del entorno'
  }
}

;(async () => {
  console.log(`Base de datos: ${servidor()}\n`)

  console.log('Filas por tabla')
  for (const tabla of TABLAS) {
    const { rows } = await pool.query(`SELECT COUNT(*)::int AS total FROM ${tabla}`)
    console.log(`  ${tabla.padEnd(10)} ${rows[0].total}`)
  }

  const usuarios = await pool.query('SELECT id, username, created_at FROM users ORDER BY id DESC LIMIT 5')
  console.log('\nÚltimos usuarios registrados')
  usuarios.rows.forEach((u) => console.log(`  #${u.id} ${u.username}  (${new Date(u.created_at).toISOString()})`))

  const posts = await pool.query('SELECT id, title, price, status, created_at FROM posts ORDER BY id DESC LIMIT 5')
  console.log('\nÚltimas publicaciones')
  posts.rows.forEach((p) => console.log(`  #${p.id} ${p.title} · ${p.price} monedas · ${p.status}  (${new Date(p.created_at).toISOString()})`))
})()
  .catch((error) => {
    console.error('No se pudo consultar la base de datos:', error.message)
    process.exitCode = 1
  })
  .finally(() => pool.end())
