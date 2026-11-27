// Punto de entrada: levanta el servidor HTTP
const app = require('./app')
const config = require('./config')
const { prepararBaseSiHaceFalta } = require('./scripts/setup-db')

const iniciar = async () => {
  // En producción (AUTO_SETUP_DB=true) una base nueva y vacía se prepara sola al primer arranque
  if (config.autoSetupDb) {
    const creada = await prepararBaseSiHaceFalta()
    console.log(
      creada
        ? 'Base de datos vacía: se crearon las tablas y los datos de ejemplo.'
        : 'La base de datos ya tiene tablas: no se modificó.',
    )
  }
  app.listen(config.port, () => {
    console.log(`API de FutStore escuchando en http://localhost:${config.port}`)
  })
}

iniciar().catch((error) => {
  console.error('No se pudo iniciar el servidor:', error.message)
  process.exit(1)
})
