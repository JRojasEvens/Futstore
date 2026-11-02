// Conexión a PostgreSQL con el paquete pg (pool de conexiones)
const { Pool } = require('pg')
const config = require('./config')

const pool = new Pool({
  connectionString: config.databaseUrl, // si no existe, pg usa PGHOST, PGUSER, etc.
  ssl: config.dbSsl ? { rejectUnauthorized: false } : undefined,
})

module.exports = pool
