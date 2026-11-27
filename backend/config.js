// Configuración centralizada: todo se lee de variables de entorno (.env)
require('dotenv').config({ quiet: true })

const isTest = process.env.NODE_ENV === 'test'

// Las pruebas usan SIEMPRE una base de datos aparte, porque reinician los datos
const databaseUrl = isTest
  ? process.env.TEST_DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/futstore_test'
  : process.env.DATABASE_URL

const jwtSecret = process.env.JWT_SECRET || (isTest ? 'secreto-solo-para-pruebas' : undefined)
if (!jwtSecret) {
  throw new Error('Falta la variable JWT_SECRET. Copia .env.example a .env y define un valor.')
}

module.exports = {
  isTest,
  port: Number(process.env.PORT) || 3000,
  databaseUrl,
  dbSsl: process.env.DB_SSL === 'true',
  // true: al iniciar, si la base está vacía (sin tablas) se crean las tablas y los datos de ejemplo
  autoSetupDb: process.env.AUTO_SETUP_DB === 'true',
  jwtSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1d',
  // Orígenes permitidos por CORS, separados por coma. Vacío = cualquier origen
  corsOrigins: (process.env.CORS_ORIGIN || '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean),
}
