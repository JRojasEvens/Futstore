// Publicaciones y mensajes al vendedor
const { Router } = require('express')
const consultas = require('../consultas')
const {
  validarCambiosPublicacion,
  validarId,
  validarMensaje,
  validarNuevaPublicacion,
  verificarToken,
} = require('../middlewares')

const router = Router()

// GET /api/posts/featured  (pública: la usa la página principal)
// Debe ir antes de /posts/:id para que "featured" no se interprete como un id
router.get('/posts/featured', async (req, res) => {
  res.json(await consultas.obtenerDestacadas())
})

// GET /api/posts  → galería con filtros, orden y paginación
router.get('/posts', verificarToken, async (req, res) => {
  res.json(await consultas.obtenerPublicaciones(req.user.id, req.query))
})

// GET /api/posts/:id  → detalle
router.get('/posts/:id', verificarToken, validarId(), async (req, res) => {
  const publicacion = await consultas.obtenerPublicacion(Number(req.params.id), req.user.id)
  if (!publicacion) return res.status(404).json({ error: 'Publicación no encontrada' })
  res.json(publicacion)
})

// POST /api/posts  → crear (el vendedor es el usuario del token)
router.post('/posts', verificarToken, validarNuevaPublicacion, async (req, res) => {
  if (!(await consultas.existeCarta(Number(req.body.card_id)))) {
    return res.status(400).json({ error: 'La carta seleccionada no existe' })
  }
  res.status(201).json(await consultas.crearPublicacion(req.user.id, req.body))
})

// Autorización: solo el vendedor puede modificar o eliminar su publicación
const soloVendedor = async (req, res, next) => {
  const publicacion = await consultas.buscarPublicacionBasica(Number(req.params.id))
  if (!publicacion) return res.status(404).json({ error: 'Publicación no encontrada' })
  if (publicacion.seller_id !== req.user.id) {
    return res.status(403).json({ error: 'No puedes modificar una publicación de otro usuario' })
  }
  next()
}

// PUT /api/posts/:id
router.put('/posts/:id', verificarToken, validarId(), validarCambiosPublicacion, soloVendedor, async (req, res) => {
  res.json(await consultas.actualizarPublicacion(Number(req.params.id), req.body))
})

// DELETE /api/posts/:id
router.delete('/posts/:id', verificarToken, validarId(), soloVendedor, async (req, res) => {
  await consultas.eliminarPublicacion(Number(req.params.id))
  res.status(204).end()
})

// POST /api/posts/:id/messages  → mensaje al vendedor
router.post('/posts/:id/messages', verificarToken, validarId(), validarMensaje, async (req, res) => {
  const publicacion = await consultas.buscarPublicacionBasica(Number(req.params.id))
  if (!publicacion) return res.status(404).json({ error: 'Publicación no encontrada' })
  if (publicacion.seller_id === req.user.id) {
    return res.status(400).json({ error: 'No puedes enviarte mensajes a ti mismo' })
  }
  res.status(201).json(await consultas.crearMensaje(publicacion.id, req.user.id, req.body.body))
})

module.exports = router
