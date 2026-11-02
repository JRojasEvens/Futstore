// Favoritos del usuario logueado (rutas privadas)
const { Router } = require('express')
const consultas = require('../consultas')
const { validarFavorito, validarId, verificarToken } = require('../middlewares')

const router = Router()

// GET /api/favorites
router.get('/favorites', verificarToken, async (req, res) => {
  res.json(await consultas.obtenerFavoritos(req.user.id))
})

// POST /api/favorites  { post_id }
router.post('/favorites', verificarToken, validarFavorito, async (req, res) => {
  const postId = Number(req.body.post_id)
  if (!(await consultas.buscarPublicacionBasica(postId))) {
    return res.status(404).json({ error: 'Publicación no encontrada' })
  }
  const favorito = await consultas.agregarFavorito(req.user.id, postId)
  if (!favorito) return res.status(409).json({ error: 'La publicación ya está en tus favoritos' })
  res.status(201).json(favorito)
})

// DELETE /api/favorites/:postId
router.delete('/favorites/:postId', verificarToken, validarId('postId'), async (req, res) => {
  await consultas.quitarFavorito(req.user.id, Number(req.params.postId))
  res.status(204).end()
})

module.exports = router
