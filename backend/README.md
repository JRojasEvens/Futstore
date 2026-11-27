# FutStore · Backend (API REST)

API REST del marketplace de cartas virtuales. Gestiona usuarios, catálogo, publicaciones, favoritos y mensajes sobre **PostgreSQL**, con autenticación y autorización mediante **JWT**. Implementa el [contrato de la API](../docs/05-contrato-api/contrato-api.md) que consume el frontend.

**Tecnologías:** Node.js 20+ · Express 5 · PostgreSQL (paquete `pg`) · jsonwebtoken · bcryptjs · cors · dotenv · Jest y Supertest

## Instalación

### Requisitos

- [Node.js](https://nodejs.org) 20 o superior
- [PostgreSQL](https://www.postgresql.org/download/) 14 o superior, en ejecución

### Pasos

```bash
cd backend

# 1. Instalar dependencias
npm install

# 2. Crear el archivo de variables de entorno y editarlo
cp .env.example .env
#    → define JWT_SECRET (cualquier texto largo) y revisa DATABASE_URL

# 3. Crear la base de datos (una sola vez)
createdb futstore
#    Sin createdb:  psql -U postgres -c "CREATE DATABASE futstore;"

# 4. Crear las tablas y cargar los datos de ejemplo
npm run db:setup

# 5. Iniciar el servidor (se reinicia solo al guardar cambios)
npm run dev
```

La API queda en **http://localhost:3000/api**. Comprueba que funciona abriendo http://localhost:3000/api/health: debe responder `{"status":"ok","database":"ok"}`.

> `npm run db:setup` ejecuta `script.sql`, que **borra y vuelve a crear** las tablas. Úsalo solo en una base de datos de desarrollo.

### Comandos

| Comando | Qué hace |
|---------|----------|
| `npm run dev` | Servidor con recarga automática (nodemon) |
| `npm start` | Servidor para producción |
| `npm run db:setup` | Crea las tablas y carga los datos de ejemplo. Se niega a correr si la base ya tiene usuarios; con `-- --force` la reinicia |
| `npm run db:generate` | Regenera `script.sql` (tablas de `schema.sql` + datos de `frontend/src/mocks/data.js`) |
| `npm run db:check` | Muestra cuántas filas hay en cada tabla y los últimos registros (útil para confirmar la base online) |
| `npm run smoke -- <api> [<frontend>]` | Prueba todas las funciones contra una API ya publicada y verifica la persistencia |
| `npm test` | Ejecuta las 66 pruebas con Jest y Supertest |

### Variables de entorno

Definidas en `.env.example`.

| Variable | Descripción |
|----------|-------------|
| `PORT` | Puerto del servidor (por defecto `3000`) |
| `DATABASE_URL` | Cadena de conexión a PostgreSQL |
| `DB_SSL` | `true` si el proveedor exige SSL (Neon, Supabase, Render) |
| `AUTO_SETUP_DB` | `true`: al iniciar, si la base no tiene tablas las crea con los datos de ejemplo (nunca toca una base que ya tiene tablas). Pensado para producción |
| `JWT_SECRET` | Clave para firmar los tokens. **Obligatoria** y secreta |
| `JWT_EXPIRES_IN` | Duración del token (por defecto `1d`) |
| `CORS_ORIGIN` | Orígenes permitidos separados por coma. Vacío = cualquiera |
| `TEST_DATABASE_URL` | Base de datos exclusiva para las pruebas |

### Datos de ejemplo

Se generan desde `frontend/src/mocks/data.js` con `npm run db:generate`, para que la base y el modo demostración del frontend tengan siempre los mismos datos. Cuentas (contraseña de todas: `12345678`): `demo@futstore.cl`, `karla@futstore.cl` y `tito@futstore.cl`. Incluye 15 cartas de jugadores ficticios y 15 publicaciones.

## Pruebas

Las pruebas usan **Supertest** contra una base de datos PostgreSQL real y distinta a la de desarrollo, porque recargan los datos antes de cada caso.

```bash
createdb futstore_test        # una sola vez
npm test
```

Si tus credenciales de PostgreSQL no son `postgres:postgres`, define `TEST_DATABASE_URL` en `.env`. Las pruebas se niegan a correr si la base de datos no tiene "test" en su nombre, para no borrar datos reales.

Cubren, entre otros, estos escenarios:

| Área | Códigos comprobados |
|------|---------------------|
| Registro `POST /api/users` | 201, 400 (datos inválidos), 409 (correo o usuario repetido) |
| Login `POST /api/login` | 200, 400, 401 |
| Middleware JWT | 401 sin token, con token falso, firmado con otra clave, vencido o de un usuario eliminado |
| Galería `GET /api/posts` | 200 con filtros, orden y paginación; defensa ante inyección SQL |
| Detalle `GET /api/posts/:id` | 200, 400, 404 |
| Crear, editar y eliminar publicación | 201, 200, 204, 400, 403 (no es el vendedor), 404 |
| Favoritos y mensajes | 201, 204, 400, 404, 409 |
| CORS | Cabeceras y petición previa (preflight) |

### Thunder Client

La carpeta incluye `thunder-collection_FutStore.json` (26 peticiones agrupadas con sus comprobaciones) y `thunder-environment_FutStore.json` (variables `baseUrl`, `token` y `postId`). Para usarlas: en la extensión Thunder Client de VS Code ve a *Collections → ⋯ → Import* e importa ambos archivos. Ejecuta primero **Login**, que guarda el token automáticamente.

## Endpoints

Base: `/api`. Los marcados con 🔒 requieren el header `Authorization: Bearer <token>`. Detalle de cada request y response en el [contrato](../docs/05-contrato-api/contrato-api.md).

| Método | Ruta | Auth | Descripción |
|--------|------|:----:|-------------|
| GET | `/health` | No | Estado del servidor y la base de datos |
| POST | `/users` | No | Registrar usuario |
| POST | `/login` | No | Iniciar sesión, devuelve el token |
| GET | `/users/me` | 🔒 | Mi perfil |
| PUT | `/users/me` | 🔒 | Editar mi perfil |
| GET | `/users/me/posts` | 🔒 | Mis publicaciones |
| GET | `/cards` | 🔒 | Catálogo de cartas |
| GET | `/posts/featured` | No | Cartas destacadas de la portada |
| GET | `/posts` | 🔒 | Galería con filtros, orden y paginación |
| GET | `/posts/:id` | 🔒 | Detalle de una publicación |
| POST | `/posts` | 🔒 | Crear publicación |
| PUT | `/posts/:id` | 🔒 | Editar publicación (solo el vendedor) |
| DELETE | `/posts/:id` | 🔒 | Eliminar publicación (solo el vendedor) |
| POST | `/posts/:id/messages` | 🔒 | Escribir al vendedor |
| GET | `/favorites` | 🔒 | Mis favoritos |
| POST | `/favorites` | 🔒 | Guardar favorito |
| DELETE | `/favorites/:postId` | 🔒 | Quitar favorito |

Todos los errores responden con el formato `{ "error": "mensaje" }`.

## Cómo se cumple cada requerimiento

| # | Requerimiento | Puntos | Dónde está |
|---|---------------|:------:|------------|
| 1 | Proyecto npm con sus dependencias | 1 | `package.json` |
| 2 | Paquete `pg` para PostgreSQL | 3 | `db.js` (pool de conexiones) y `consultas.js` (consultas parametrizadas) |
| 3 | Autenticación y autorización con JWT | 2 | `routes/auth.js` firma el token en el login; `verificarToken` lo valida; en `routes/posts.js` solo el vendedor puede editar o eliminar (403) |
| 4 | CORS | 1 | `app.js` |
| 5 | Middlewares que validan credenciales y token | 2 | `middlewares.js`: `verificarToken`, `verificarCredenciales`, `validarRegistro`, `validarNuevaPublicacion` y otros |
| 6 | Pruebas de al menos 4 rutas con códigos de estado | 1 | `tests/api.test.js` (66 pruebas) |

## Seguridad

- Las contraseñas se guardan con **bcrypt**, nunca en texto plano.
- Todas las consultas SQL usan parámetros (`$1`, `$2`…); el orden de los listados usa una lista blanca. Hay una prueba que intenta una inyección SQL.
- El login responde igual si el correo no existe o la clave es incorrecta, y tarda lo mismo, para no revelar qué cuentas existen.
- El token se valida en cada petición y se comprueba que el usuario todavía exista.
- El vendedor de una publicación sale siempre del token, nunca del cuerpo de la petición.

## Estructura

```
backend/
├── index.js        arranca el servidor
├── app.js          aplicación Express: CORS, JSON, rutas y manejo de errores
├── config.js       variables de entorno
├── db.js           pool de conexiones a PostgreSQL
├── consultas.js    consultas SQL
├── middlewares.js  validación de token y de datos
├── routes/         auth, users, cards, posts y favorites
├── scripts/        setup-db.js (carga script.sql)
├── tests/          pruebas con Jest y Supertest
├── schema.sql      tablas (parte fija)
├── script.sql      tablas y datos de ejemplo (generado con npm run db:generate)
└── thunder-*.json  colección y entorno de Thunder Client
```

Diferencias con la estructura de ejemplo del enunciado:

- **`secretKey.js`:** la clave para firmar los tokens se lee de la variable de entorno `JWT_SECRET` (en `config.js`) en vez de un archivo, para que no se publique en GitHub.
- **Colección de Thunder Client:** se llama `thunder-collection_FutStore.json` y además incluye su archivo de entorno.
- **Más módulos:** `app.js`, `config.js`, `db.js` y la carpeta `routes/` separan aún más las responsabilidades del servidor.

## Despliegue

Pasos para publicar la API en Render con la base de datos en Neon, y para verificar la integración: [`docs/06-despliegue`](../docs/06-despliegue/README.md).
