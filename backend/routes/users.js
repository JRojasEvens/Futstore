// Perfil del usuario logueado (rutas privadas)
const { Router } = require('express')
const consultas = require('../consultas')
const { validarPerfil, verificarToken } = require('../middlewares')

const router = Router()

// GET /api/users/me
router.get('/users/me', verificarToken, async (req, res) => {
  res.json(await consultas.buscarUsuarioPorId(req.user.id))
})

// PUT /api/users/me
router.put('/users/me', verificarToken, validarPerfil, async (req, res) => {
  const { username, picture } = req.body
  if (username !== undefined && (await consultas.existeUsername(username, req.user.id))) {
    return res.status(409).json({ error: 'El nombre de usuario ya existe' })
  }
  res.json(await consultas.actualizarUsuario(req.user.id, { username, picture }))
})

// GET /api/users/me/posts
router.get('/users/me/posts', verificarToken, async (req, res) => {
  res.json(await consultas.obtenerPublicacionesDeUsuario(req.user.id))
})

module.exports = router
