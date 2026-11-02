// Registro e inicio de sesión (rutas públicas)
const { Router } = require('express')
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const config = require('../config')
const consultas = require('../consultas')
const { verificarCredenciales, validarRegistro } = require('../middlewares')

const router = Router()

// Hash de relleno: así el login tarda lo mismo exista o no el correo
const HASH_RELLENO = bcrypt.hashSync('relleno-para-igualar-tiempos', 10)

// POST /api/users  → registrar usuario
router.post('/users', verificarCredenciales, validarRegistro, async (req, res) => {
  const { username, email, password, picture } = req.body

  if (await consultas.buscarUsuarioPorEmail(email)) {
    return res.status(409).json({ error: 'El correo ya está registrado' })
  }
  if (await consultas.existeUsername(username)) {
    return res.status(409).json({ error: 'El nombre de usuario ya existe' })
  }

  const usuario = await consultas.crearUsuario({ username, email, password, picture })
  res.status(201).json(usuario)
})

// POST /api/login  → devuelve el token JWT y los datos del usuario
router.post('/login', verificarCredenciales, async (req, res) => {
  const { email, password } = req.body
  const usuario = await consultas.buscarUsuarioPorEmail(email)
  const claveValida = await consultas.verificarClave(password, usuario?.password_hash ?? HASH_RELLENO)

  if (!usuario || !claveValida) {
    return res.status(401).json({ error: 'Correo o contraseña incorrectos' })
  }

  const token = jwt.sign({ id: usuario.id }, config.jwtSecret, { expiresIn: config.jwtExpiresIn })
  res.json({
    token,
    user: { id: usuario.id, username: usuario.username, email: usuario.email, picture: usuario.picture },
  })
})

module.exports = router
