// Punto de entrada: levanta el servidor HTTP
const app = require('./app')
const config = require('./config')

app.listen(config.port, () => {
  console.log(`API de FutStore escuchando en http://localhost:${config.port}`)
})
