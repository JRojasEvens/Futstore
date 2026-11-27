# Registro de cambios

Cada hito se publica con un commit `Hito N: …` y una etiqueta de git `hito-N`.

## Hito 4 · Integración y despliegue

- `render.yaml`: configuración para publicar la API en Render, con la base de datos PostgreSQL en Neon.
- Backend: `AUTO_SETUP_DB` prepara una base vacía al primer arranque sin tocar datos existentes; `npm run db:setup` ya no pisa una base con usuarios.
- Backend: la conexión con SSL funciona con las URLs que entregan Neon y otros proveedores.
- Backend: nuevos comandos `npm run db:check` (qué hay guardado en la base) y `npm run smoke` (prueba toda la integración contra la API publicada).
- Frontend: el pie de página indica si usa datos de demostración o la API real; aviso de carga para el primer acceso a un servidor dormido; la URL de la API tolera una barra final; regla de rutas para Netlify.
- Nueva guía paso a paso con lista de comprobación: `docs/06-despliegue`.
- Rediseño visual: fondo negro, logo morado y el resto en blanco y escala de grises. Las tarjetas se aclaran según su rareza. Tipografías incluidas en el proyecto (ya no se cargan desde Google) y capturas en el README.
- Los datos de ejemplo quedan en un único archivo (`frontend/src/mocks/data.js`); `npm run db:generate` regenera `backend/script.sql` a partir de él (nuevo `backend/schema.sql` con las tablas).
- Las pruebas del backend y del frontend calculan lo esperado desde los propios datos, así no dependen de nombres concretos de jugadores.
- Corrección: el proyecto quedaba con un error de compilación por una importación duplicada en `PlayerCard`; ya compila y pasa todas las pruebas.
- Verificado en local: la interfaz completa contra la API real y PostgreSQL (registro, favoritos y publicaciones quedan guardados).

## Hito 3 · Desarrollo Backend

- Nueva carpeta `backend/`: API REST con Node.js, Express 5 y PostgreSQL (paquete `pg`).
- Autenticación con JWT, contraseñas con bcrypt y autorización por dueño de la publicación (403).
- Middlewares para validar token, credenciales y datos de entrada; CORS configurable.
- `script.sql` con las tablas del diseño y datos de ejemplo; `npm run db:setup` lo carga.
- 65 pruebas con Jest y Supertest contra PostgreSQL, y colección de Thunder Client con 26 peticiones.
- Nuevo endpoint público `GET /api/posts/featured` (cartas destacadas de la portada), documentado en el contrato.
- Frontend: el cliente HTTP ya no falla fuera del navegador si la sesión expira.
- Corrección: `docs/03-dependencias/dependencias.md` estaba vacío en el repositorio.
- README unificado: se eliminaron los restos de un conflicto de merge.

## Hito 2 · Desarrollo Frontend

- Nueva carpeta `frontend/`: aplicación React creada con Vite.
- React Router con rutas públicas y privadas, Context API (sesión, favoritos y avisos) y hooks propios.
- Capa de servicios lista para el contrato de la API, con modo demostración sin backend.
- 27 pruebas con Vitest y Testing Library.
- Deploy en Vercel: https://futstore-two.vercel.app

## Hito 1 · Diseño y prototipo

- Carpeta `docs/`: 8 bocetos de las vistas, mapa de navegación (público y privado), dependencias, diseño de la base de datos y contrato de la API REST.
