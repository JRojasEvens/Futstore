// Aplicación Express (sin levantar el servidor, así se puede probar con supertest)
const cors = require('cors')
const express = require('express')
const config = require('./config')
const routes = require('./routes')

const app = express()

// CORS: permite las consultas desde otros orígenes (el frontend en Vercel o localhost)
app.use(cors({ origin: config.corsOrigins.length ? config.corsOrigins : true }))
app.use(express.json({ limit: '100kb' }))

app.get('/', (req, res) => {
  res.json({ name: 'FutStore API', status: 'ok', base: '/api', health: '/api/health' })
})

app.use('/api', routes)

// Ruta inexistente
app.use((req, res) => {
  res.status(404).json({ error: 'Ruta no encontrada' })
})

// Manejo central de errores: siempre responde { error: String }
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'El cuerpo de la petición no es un JSON válido' })
  if (err.type === 'entity.too.large') return res.status(413).json({ error: 'La petición es demasiado grande' })
  if (err.code === '23505') return res.status(409).json({ error: 'El registro ya existe' })
  if (err.code === '23503') return res.status(400).json({ error: 'Una referencia indicada no existe' })
  if (!config.isTest) console.error(err)
  res.status(500).json({ error: 'Error interno del servidor' })
})

module.exports = app
