# FutStore · Marketplace de cartas virtuales

Aplicación web donde los usuarios compran y publican **cartas virtuales de jugadores de fútbol** (con valoración, posición, rareza y estadísticas), inspirada en sitios de comunidad como FUT.GG. Los precios se expresan en monedas virtuales.

Está formada por un **frontend en React** (`frontend/`) y una **API REST con Node.js, Express y PostgreSQL** (`backend/`).

## Enlaces

| | |
|---|---|
| **Deploy (Vercel)** | **https://futstore-two.vercel.app** |
| **API (backend)** | _Aún no desplegada: el deploy funciona en modo demostración. Ver [Despliegue de la API](#despliegue-de-la-api-render--neon)_ |
| **Repositorio (GitHub)** | https://github.com/JRojasEvens/Futstore |

> **Para probarla rápido:** entra al deploy e inicia sesión con la cuenta de demostración `demo@futstore.cl` / `12345678`, o crea tu propia cuenta desde "Regístrate".

## Avance por hitos

El proyecto se construye en 5 hitos y este repositorio se actualiza con cada uno (cada entrega queda marcada con una etiqueta de git, por ejemplo `hito-3`). El detalle de cada cambio está en [`CHANGELOG.md`](CHANGELOG.md).

| Hito | Contenido | Estado | Dónde |
|------|-----------|--------|-------|
| 1 · Diseño y prototipo | Bocetos, navegación, dependencias, base de datos y contrato de la API | Completado | [`docs/`](docs/) |
| 2 · Desarrollo Frontend | Aplicación React con React Router, Context API y hooks | Completado | [`frontend/`](frontend/README.md) |
| 3 · Desarrollo Backend | API REST con Express, PostgreSQL, JWT, CORS y pruebas | Completado | [`backend/`](backend/README.md) |
| 4 | Por definir | Pendiente | |
| 5 | Por definir | Pendiente | |

## Funcionalidades

- **Página principal pública** con cartas destacadas y acceso por rareza.
- **Registro e inicio de sesión.** La sesión se mantiene al recargar la página y se cierra con "Cerrar sesión".
- **Tienda** con filtros (jugador, rareza, posición, club, valoración y precio), orden, paginación y filtros guardados en la URL.
- **Detalle de una publicación** con estadísticas de la carta, datos del vendedor y envío de mensajes.
- **Publicar una carta** eligiéndola del catálogo, con vista previa en vivo.
- **Favoritos:** guardar y quitar publicaciones desde cualquier vista.
- **Mi perfil:** editar nombre y foto, ver y administrar mis publicaciones (editar, pausar, marcar como vendida, eliminar) y mis favoritos.
- **Vistas públicas y privadas:** las vistas privadas redirigen a `/login` y, tras iniciar sesión, devuelven al usuario a la página que quería abrir.

## Tecnologías

**Frontend:** React 19 · Vite · React Router · Context API · Bootstrap y React Bootstrap · Axios · Vitest y Testing Library

**Backend:** Node.js · Express 5 · PostgreSQL (`pg`) · JWT (jsonwebtoken) · bcryptjs · CORS · Jest y Supertest

## Instalación

### Requisitos

- [Node.js](https://nodejs.org) 20 o superior (incluye `npm`)
- [Git](https://git-scm.com)
- [PostgreSQL](https://www.postgresql.org/download/) 14 o superior (solo si vas a usar el backend)

### Opción A · Solo el frontend (modo demostración)

No necesita base de datos ni backend.

```bash
# 1. Clonar el repositorio
git clone https://github.com/JRojasEvens/Futstore.git
cd Futstore/frontend

# 2. Instalar dependencias
npm install

# 3. (Opcional) crear el archivo de variables de entorno
cp .env.example .env

# 4. Iniciar la aplicación
npm run dev
```

Abre **http://localhost:5173** en el navegador.

### Comandos disponibles

Se ejecutan dentro de la carpeta `frontend/`:

| Comando | Qué hace |
|---------|----------|
| `npm run dev` | Inicia el servidor de desarrollo |
| `npm run build` | Genera la versión de producción en `dist/` |
| `npm run preview` | Sirve localmente la versión de producción |
| `npm run lint` | Revisa la calidad del código |
| `npm test` | Ejecuta las 27 pruebas automáticas |

### Variables de entorno

Están en `frontend/.env.example`. La aplicación funciona sin crear el `.env`.

| Variable | Valor por defecto | Descripción |
|----------|-------------------|-------------|
| `VITE_USE_MOCK` | `true` | `true`: modo demostración, sin servidor. `false`: usa la API real |
| `VITE_API_URL` | `http://localhost:3000/api` | URL base de la API REST (solo si `VITE_USE_MOCK=false`) |

### Modo demostración

El proyecto incluye datos de ejemplo (jugadores ficticios) que respetan el formato del [contrato de la API](docs/05-contrato-api/contrato-api.md), por lo que funciona completo sin backend. Los cambios (cuentas nuevas, publicaciones, favoritos) se guardan en el `localStorage` del navegador de cada visitante. Cuentas disponibles:

| Usuario | Correo | Contraseña |
|---------|--------|------------|
| demo | `demo@futstore.cl` | `12345678` |
| karla_fut | `karla@futstore.cl` | `12345678` |
| tito_cards | `tito@futstore.cl` | `12345678` |

Para conectar un backend real, define en `frontend/.env` `VITE_USE_MOCK=false` y `VITE_API_URL` con la dirección de la API. No hay que modificar ninguna pantalla porque el cliente (`src/services/httpApi.js`) implementa cada endpoint del contrato.

## Instalación con backend (API REST + PostgreSQL)

Para usar la aplicación con la API real y la base de datos PostgreSQL:

**1. Levantar la API** (más detalle en [`backend/README.md`](backend/README.md))

```bash
cd backend
npm install
cp .env.example .env        # define JWT_SECRET y revisa DATABASE_URL
createdb futstore           # crea la base de datos (una sola vez)
npm run db:setup            # crea las tablas y carga datos de ejemplo
npm run dev                 # http://localhost:3000/api
```

Comprueba que funciona en http://localhost:3000/api/health.

**2. Conectar el frontend a la API.** En `frontend/.env` pon:

```
VITE_USE_MOCK=false
VITE_API_URL=http://localhost:3000/api
```

**3. Iniciar el frontend** en otra terminal:

```bash
cd frontend
npm install
npm run dev                 # http://localhost:5173
```

Las cuentas de ejemplo son las mismas del modo demostración (`demo@futstore.cl` / `12345678`).

**Pruebas del backend** (usan una base de datos aparte):

```bash
cd backend
createdb futstore_test      # una sola vez
npm test
```

## Despliegue en Vercel

1. Sube el proyecto a GitHub.
2. En [vercel.com](https://vercel.com) elige **Add New → Project** e importa el repositorio.
3. Deja la configuración tal cual: el archivo `vercel.json` ya indica cómo instalar, compilar y publicar `frontend/dist`. Si prefieres, puedes poner **Root Directory** en `frontend` y también funciona.
4. (Opcional) En **Environment Variables** agrega `VITE_USE_MOCK` con el valor `true`.
5. Presiona **Deploy** y copia la URL resultante en la tabla de "Enlaces" de este README.

Cada `git push` a la rama `main` vuelve a desplegar automáticamente. Las rutas como `/tienda` o `/perfil` funcionan al recargar gracias a la regla de reescritura de `vercel.json`.

## Despliegue de la API (Render + Neon)

Para que la aplicación publicada use la API real y no el modo demostración, hay que publicar la base de datos y el servidor.

**1. Base de datos en [Neon](https://neon.tech)** (PostgreSQL gratuito)

1. Crea una cuenta y un proyecto nuevo.
2. Copia la **connection string** (empieza con `postgresql://`).
3. Desde tu computador, carga las tablas y los datos de ejemplo en esa base:

```bash
cd backend
DATABASE_URL="PEGA-AQUI-LA-CONNECTION-STRING" DB_SSL=true JWT_SECRET=temporal npm run db:setup
```

**2. Servidor en [Render](https://render.com)**

1. *New → Web Service* e importa el repositorio de GitHub.
2. Configura: **Root Directory** `backend`, **Build Command** `npm install`, **Start Command** `npm start`.
3. En *Environment* agrega:

| Variable | Valor |
|----------|-------|
| `DATABASE_URL` | La connection string de Neon |
| `DB_SSL` | `true` |
| `JWT_SECRET` | Un texto largo y aleatorio |
| `CORS_ORIGIN` | La URL de tu frontend en Vercel (por ejemplo `https://futstore.vercel.app`) |

4. Despliega y prueba `https://TU-SERVICIO.onrender.com/api/health`.

> El plan gratuito de Render duerme el servicio tras un rato sin uso: la primera petición puede tardar cerca de un minuto.

**3. Conectar el frontend publicado.** En Vercel, *Settings → Environment Variables*, agrega:

| Variable | Valor |
|----------|-------|
| `VITE_USE_MOCK` | `false` |
| `VITE_API_URL` | `https://TU-SERVICIO.onrender.com/api` |

Luego *Deployments → Redeploy* (las variables `VITE_` se aplican al compilar). Después pon los links reales en la tabla de "Enlaces" de este README.

## Rutas de la aplicación

| Ruta | Acceso | Vista |
|------|--------|-------|
| `/` | Pública | Página principal |
| `/registro` | Pública | Registro de usuarios |
| `/login` | Pública | Inicio de sesión |
| `/tienda` | Privada | Galería de publicaciones |
| `/tienda/:id` | Privada | Detalle de una publicación |
| `/publicar` | Privada | Formulario para crear una publicación |
| `/perfil` | Privada | Mi perfil (redirige a mis publicaciones) |
| `/perfil/publicaciones` | Privada | Mis publicaciones |
| `/perfil/favoritos` | Privada | Mis favoritos |

## Estructura del proyecto

```
futstore/
├── frontend/              aplicación React
│   ├── src/
│   │   ├── components/    piezas reutilizables (navbar, tarjeta, filtros, modales...)
│   │   ├── context/       UserContext, MarketContext, ToastContext
│   │   ├── hooks/         useFetch, useDebounce, usePostFilters, useUser...
│   │   ├── mocks/         datos de demostración
│   │   ├── pages/         una página por vista
│   │   ├── services/      cliente HTTP, API real y API simulada
│   │   ├── test/          pruebas automáticas
│   │   └── utils/         constantes y formato de precios
│   ├── .env.example
│   └── vercel.json
├── backend/               API REST (Express + PostgreSQL + JWT)
│   ├── routes/            rutas por módulo
│   ├── consultas.js       consultas SQL
│   ├── middlewares.js     validación de token y datos
│   ├── script.sql         tablas y datos de ejemplo
│   ├── tests/             pruebas con Supertest
│   └── .env.example
├── docs/                  documentación de diseño (bocetos, navegación, base de datos y contrato de la API)
└── vercel.json
```

Más detalle técnico en [`frontend/README.md`](frontend/README.md) (hooks, contextos y decisiones) y [`backend/README.md`](backend/README.md) (endpoints, seguridad y pruebas).

## Documentación de diseño

La planificación inicial del proyecto está en [`docs/`](docs/): [bocetos](docs/01-bocetos/README.md), [mapa de navegación](docs/02-navegacion/README.md), [dependencias](docs/03-dependencias/dependencias.md), [base de datos](docs/04-base-de-datos/README.md) y [contrato de la API REST](docs/05-contrato-api/contrato-api.md).

## Autor

Jorge Rojas Evens
