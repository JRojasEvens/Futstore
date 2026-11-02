// Middlewares: validan credenciales, token y datos de entrada antes de llegar a las rutas
const jwt = require('jsonwebtoken')
const config = require('./config')
const consultas = require('./consultas')

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const STATUS = ['available', 'paused', 'sold']

const esTexto = (v) => typeof v === 'string'
// Entero entre 1 y el máximo de un INTEGER de PostgreSQL (acepta "5" y 5, no [5] ni true)
const esEnteroPositivo = (v) =>
  (typeof v === 'number' || (typeof v === 'string' && v.trim() !== '')) &&
  Number.isInteger(Number(v)) &&
  Number(v) > 0 &&
  Number(v) <= 2147483647
const error400 = (res, mensaje) => res.status(400).json({ error: mensaje })

// ---------- Autenticación y autorización ----------

// Exige el header "Authorization: Bearer <token>" y deja el usuario en req.user
const verificarToken = async (req, res, next) => {
  const [tipo, token] = (req.header('Authorization') || '').split(' ')
  if (tipo !== 'Bearer' || !token) {
    return res.status(401).json({ error: 'Token no proporcionado' })
  }
  let payload
  try {
    payload = jwt.verify(token, config.jwtSecret)
  } catch {
    return res.status(401).json({ error: 'Token inválido o expirado' })
  }
  // El token puede ser válido pero de un usuario que ya no existe
  const usuario = await consultas.buscarUsuarioPorId(payload.id)
  if (!usuario) return res.status(401).json({ error: 'Token inválido o expirado' })
  req.user = { id: usuario.id, username: usuario.username, email: usuario.email }
  next()
}

// ---------- Validación de datos ----------

// Login y registro: correo y contraseña obligatorios con formato correcto
const verificarCredenciales = (req, res, next) => {
  const { email, password } = req.body ?? {}
  if (!esTexto(email) || !esTexto(password) || !email.trim() || !password) {
    return error400(res, 'El correo y la contraseña son obligatorios')
  }
  if (!EMAIL_REGEX.test(email.trim())) return error400(res, 'El correo no tiene un formato válido')
  next()
}

const validarRegistro = (req, res, next) => {
  const { username, password, picture } = req.body ?? {}
  if (!esTexto(username) || username.trim().length < 3 || username.trim().length > 40) {
    return error400(res, 'El nombre de usuario debe tener entre 3 y 40 caracteres')
  }
  if (password.length < 8) return error400(res, 'La contraseña debe tener al menos 8 caracteres')
  if (password.length > 72) return error400(res, 'La contraseña no puede superar los 72 caracteres')
  if (picture !== undefined && !esTexto(picture)) return error400(res, 'La foto debe ser una URL en texto')
  next()
}

const validarPerfil = (req, res, next) => {
  const { username, picture } = req.body ?? {}
  if (username === undefined && picture === undefined) return error400(res, 'No hay cambios para guardar')
  if (username !== undefined && (!esTexto(username) || username.trim().length < 3 || username.trim().length > 40)) {
    return error400(res, 'El nombre de usuario debe tener entre 3 y 40 caracteres')
  }
  if (picture !== undefined && !esTexto(picture)) return error400(res, 'La foto debe ser una URL en texto')
  next()
}

// Parámetro :id numérico
const validarId = (nombre = 'id') => (req, res, next) => {
  if (!/^\d+$/.test(req.params[nombre])) return error400(res, 'El identificador no es válido')
  next()
}

const validarNuevaPublicacion = (req, res, next) => {
  const { card_id, title, description, price, image_url } = req.body ?? {}
  if (!esEnteroPositivo(card_id)) return error400(res, 'Selecciona una carta del catálogo')
  if (!esTexto(title) || !title.trim()) return error400(res, 'El título es obligatorio')
  if (title.trim().length > 120) return error400(res, 'El título no puede superar los 120 caracteres')
  if (!esEnteroPositivo(price)) return error400(res, 'El precio debe ser un número entero mayor a 0')
  if (description !== undefined && !esTexto(description)) return error400(res, 'La descripción debe ser texto')
  if (image_url !== undefined && !esTexto(image_url)) return error400(res, 'La imagen debe ser una URL en texto')
  next()
}

const validarCambiosPublicacion = (req, res, next) => {
  const { title, description, price, status } = req.body ?? {}
  if ([title, description, price, status].every((v) => v === undefined)) {
    return error400(res, 'No hay cambios para guardar')
  }
  if (title !== undefined && (!esTexto(title) || !title.trim() || title.trim().length > 120)) {
    return error400(res, 'El título es obligatorio y no puede superar los 120 caracteres')
  }
  if (price !== undefined && !esEnteroPositivo(price)) return error400(res, 'El precio debe ser un número entero mayor a 0')
  if (description !== undefined && !esTexto(description)) return error400(res, 'La descripción debe ser texto')
  if (status !== undefined && !STATUS.includes(status)) return error400(res, 'El estado debe ser available, paused o sold')
  next()
}

const validarMensaje = (req, res, next) => {
  const { body } = req.body ?? {}
  if (!esTexto(body) || !body.trim()) return error400(res, 'Escribe un mensaje')
  if (body.length > 1000) return error400(res, 'El mensaje no puede superar los 1000 caracteres')
  next()
}

const validarFavorito = (req, res, next) => {
  if (!esEnteroPositivo(req.body?.post_id)) return error400(res, 'Debes indicar la publicación (post_id)')
  next()
}

module.exports = {
  verificarToken,
  verificarCredenciales,
  validarRegistro,
  validarPerfil,
  validarId,
  validarNuevaPublicacion,
  validarCambiosPublicacion,
  validarMensaje,
  validarFavorito,
}
