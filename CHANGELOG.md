# Registro de cambios

Cada hito se publica con un commit `Hito N: …` y una etiqueta de git `hito-N`.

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
