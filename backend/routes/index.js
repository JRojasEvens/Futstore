const { Router } = require('express')
const pool = require('../db')

const router = Router()

// GET /api/health  → comprueba que el servidor y la base de datos responden
router.get('/health', async (req, res) => {
  try {
    await pool.query('SELECT 1')
    res.json({ status: 'ok', database: 'ok' })
  } catch {
    res.status(503).json({ status: 'error', database: 'sin conexión' })
  }
})

router.use(require('./auth'))
router.use(require('./users'))
router.use(require('./cards'))
router.use(require('./posts'))
router.use(require('./favorites'))

module.exports = router
