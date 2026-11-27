// Prepara la base de datos ejecutando script.sql (tablas + datos de ejemplo)
//
// Uso:  npm run db:setup            → falla si la base ya tiene usuarios (protege datos reales)
//       npm run db:setup -- --force → borra todo y vuelve a cargar los datos de ejemplo
const fs = require('fs')
const path = require('path')
const pool = require('../db')

// Borra y recrea las tablas. Úsalo solo en bases de desarrollo o de pruebas
const ejecutarScript = async () => {
  const sql = fs.readFileSync(path.join(__dirname, '..', 'script.sql'), 'utf8')
  await pool.query(sql)
}

const existenTablas = async () => {
  const { rows } = await pool.query("SELECT to_regclass('public.users') AS tabla")
  return Boolean(rows[0].tabla)
}

const hayUsuarios = async () => {
  if (!(await existenTablas())) return false
  const { rows } = await pool.query('SELECT COUNT(*)::int AS total FROM users')
  return rows[0].total > 0
}

// Para el arranque en producción: solo crea todo si la base está vacía (nunca toca datos existentes)
// Devuelve true si creó las tablas, false si ya existían
const prepararBaseSiHaceFalta = async () => {
  if (await existenTablas()) return false
  await ejecutarScript()
  return true
}

module.exports = { ejecutarScript, prepararBaseSiHaceFalta }

if (require.main === module) {
  const forzar = process.argv.includes('--force')
  ;(async () => {
    if (!forzar && (await hayUsuarios())) {
      console.error(
        'La base de datos ya tiene usuarios. Para no borrar datos reales no se hizo nada.\n' +
          'Si de verdad quieres reiniciarla ejecuta: npm run db:setup -- --force',
      )
      process.exitCode = 1
      return
    }
    await ejecutarScript()
    console.log('Base de datos lista (tablas y datos de ejemplo cargados).')
  })()
    .catch((error) => {
      console.error('No se pudo preparar la base de datos:', error.message)
      process.exitCode = 1
    })
    .finally(() => pool.end())
}
