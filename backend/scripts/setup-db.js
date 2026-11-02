// Crea las tablas y carga los datos de ejemplo ejecutando script.sql
// Uso: npm run db:setup   (usa DATABASE_URL del archivo .env)
const fs = require('fs')
const path = require('path')
const pool = require('../db')

const ejecutarScript = async () => {
  const sql = fs.readFileSync(path.join(__dirname, '..', 'script.sql'), 'utf8')
  await pool.query(sql)
}

module.exports = { ejecutarScript }

if (require.main === module) {
  ejecutarScript()
    .then(() => console.log('Base de datos lista (tablas y datos de ejemplo cargados).'))
    .catch((error) => {
      console.error('No se pudo preparar la base de datos:', error.message)
      process.exitCode = 1
    })
    .finally(() => pool.end())
}
