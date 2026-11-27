// Conexión a PostgreSQL con el paquete pg (pool de conexiones)
const { Pool } = require('pg')
const config = require('./config')

// Los proveedores (Neon, Render, Supabase) entregan URLs con "?sslmode=require&channel_binding=require".
// Con esos parámetros pg ignora el ajuste ssl de abajo, así que cuando DB_SSL=true se quitan
// de la URL y el SSL se controla solo con DB_SSL.
const limpiarUrl = (url) => {
  try {
    const u = new URL(url)
    u.searchParams.delete('sslmode')
    u.searchParams.delete('channel_binding')
    return u.toString()
  } catch {
    return url
  }
}

const pool = new Pool({
  // si no hay URL, pg usa PGHOST, PGUSER, etc.
  connectionString: config.dbSsl && config.databaseUrl ? limpiarUrl(config.databaseUrl) : config.databaseUrl,
  ssl: config.dbSsl ? { rejectUnauthorized: false } : undefined,
})

module.exports = pool
