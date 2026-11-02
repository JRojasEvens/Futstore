// Catálogo de cartas (ruta privada)
const { Router } = require('express')
const consultas = require('../consultas')
const { verificarToken } = require('../middlewares')

const router = Router()

// GET /api/cards?search=&rarity=&position=
router.get('/cards', verificarToken, async (req, res) => {
  res.json(await consultas.obtenerCartas(req.query))
})

module.exports = router
