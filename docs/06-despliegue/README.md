# Hito 4 · Integración y despliegue

Guía para publicar FutStore en internet. El proyecto se divide en tres servicios, cada uno en la plataforma que mejor le acomoda:

| Pieza | Plataforma | Plan | Por qué |
|-------|------------|------|---------|
| Base de datos PostgreSQL | [Neon](https://neon.tech) | Gratuito | Es permanente. La base gratuita de Render se borra a los 30 días |
| API (backend) | [Render](https://render.com) | Gratuito | Despliega desde GitHub con el archivo `render.yaml` del repositorio |
| Aplicación cliente (frontend) | [Vercel](https://vercel.com) | Gratuito | Ya está publicada en https://futstore-two.vercel.app |

Se hace en este orden, porque cada paso necesita un dato del anterior:

**Neon (base de datos) → Render (API) → Vercel (conectar el frontend) → Verificación**

> **Límites del plan gratuito.** Render "duerme" la API tras 15 minutos sin uso y la primera petición después tarda cerca de un minuto en responder. Neon también suspende la base cuando no se usa, pero despierta en pocos segundos. Antes de mostrar el proyecto, abre la aplicación y espera a que cargue.

---

## Paso 1 · Base de datos en Neon (requerimiento 3)

1. Entra a [neon.tech](https://neon.tech) e inicia sesión con tu cuenta de GitHub.
2. Crea un proyecto: **Project name** `futstore`, la versión de Postgres que venga por defecto y la región **AWS US East (N. Virginia)**, que es la misma que usará Render.
3. Al terminar aparece la ventana **Connect to your database**. Copia la **connection string**. Se ve así:

   ```
   postgresql://usuario:clave@ep-algo-123456.us-east-1.aws.neon.tech/neondb?sslmode=require
   ```

   Guárdala en un lugar privado: contiene la contraseña. **No la subas a GitHub ni la pegues en el README.**

No hace falta crear tablas a mano. La API las crea al primer arranque (paso 2).

## Paso 2 · API en Render (requerimiento 2)

1. Entra a [render.com](https://render.com) e inicia sesión con GitHub.
2. Presiona **New + → Blueprint** y elige el repositorio `JRojasEvens/Futstore`. Render lee el archivo `render.yaml` de la raíz y prepara el servicio `futstore-api`.
3. Cuando pida los valores secretos, pega en **DATABASE_URL** la connection string de Neon.
4. Presiona **Apply** o **Deploy Blueprint** y espera a que termine el despliegue (unos minutos).
5. Copia la URL del servicio. Termina en `.onrender.com`.
6. Comprueba que funciona abriendo en el navegador `https://TU-SERVICIO.onrender.com/api/health`. Debe responder:

   ```json
   {"status":"ok","database":"ok"}
   ```

   Esa respuesta confirma que **la API está publicada y conectada a la base de datos de Neon**.

Qué hace el archivo `render.yaml` por ti:

| Variable | Valor | Para qué |
|----------|-------|----------|
| `DATABASE_URL` | la de Neon (la pegas tú) | Conexión a la base de datos |
| `DB_SSL` | `true` | Neon exige conexión cifrada |
| `AUTO_SETUP_DB` | `true` | Si la base está vacía, crea las tablas y carga los datos de ejemplo al iniciar. Si ya tiene tablas, **no toca nada** |
| `JWT_SECRET` | generado por Render | Clave con la que se firman los tokens |
| `CORS_ORIGIN` | `https://futstore-two.vercel.app` | Frontend autorizado a consultar la API |

> **¿Prefieres crear el servicio a mano?** En Render: *New + → Web Service*, repositorio `Futstore`, **Root Directory** `backend`, **Build Command** `npm install`, **Start Command** `npm start`, plan Free, y agrega a mano las 5 variables de la tabla. Es lo mismo que hace el Blueprint.

## Paso 3 · Aplicación cliente en Vercel e integración (requerimientos 1 y 4)

El frontend ya está publicado, pero usa datos de demostración. Hay que decirle que use la API real:

1. En [vercel.com](https://vercel.com) abre el proyecto → **Settings → Environment Variables**.
2. Agrega estas dos variables para el entorno **Production**:

   | Nombre | Valor |
   |--------|-------|
   | `VITE_USE_MOCK` | `false` |
   | `VITE_API_URL` | `https://TU-SERVICIO.onrender.com/api` |

3. Ve a **Deployments**, abre el menú `⋯` del último despliegue y presiona **Redeploy**. Es obligatorio: las variables `VITE_` se incorporan al compilar, no mientras la página corre.
4. Abre https://futstore-two.vercel.app. En el pie de la página debe decir **"Conectado a la API"** (antes decía "Modo demostración").

## Paso 4 · Verificación

### Prueba automática de toda la integración

Desde tu computador, en la carpeta `backend/` (con `npm install` hecho), ejecuta:

```bash
npm run smoke -- https://TU-SERVICIO.onrender.com https://futstore-two.vercel.app
```

Recorre las funciones principales contra la API publicada: registro, login, rutas protegidas, galería, detalle, crear y editar publicación, favoritos y mensajes. Después de cada escritura **vuelve a leer el dato para comprobar que se guardó**, y verifica que CORS permite al frontend de Vercel. La primera petición puede tardar un minuto si la API estaba dormida. Si todo está bien, termina con:

```
✔ Todo funciona: la API y la base de datos guardan y devuelven los datos.
```

### Confirmar que la base de datos online guarda los datos

El enunciado pide confirmar en el servicio de base de datos que los datos se gestionan. Hay dos formas:

**A. Desde el panel de Neon.** Abre tu proyecto → **SQL Editor** y ejecuta:

```sql
SELECT id, username, created_at FROM users ORDER BY id DESC LIMIT 5;
SELECT id, title, price, status FROM posts ORDER BY id DESC LIMIT 5;
```

**B. Desde tu computador**, en `backend/`:

```bash
DATABASE_URL="PEGA-LA-CONNECTION-STRING-DE-NEON" DB_SSL=true JWT_SECRET=x npm run db:check
```

Muestra cuántas filas tiene cada tabla y los últimos usuarios y publicaciones. En ambos casos aparecerá el usuario `smoke_…` que creó la prueba automática, o el que registres tú desde la aplicación.

### Lista de comprobación manual desde la aplicación

Abre https://futstore-two.vercel.app y verifica cada punto. Después de los puntos con datos nuevos, recarga la página para comprobar la persistencia.

- [ ] La portada carga las cartas destacadas.
- [ ] Registrar un usuario nuevo funciona y entra a la tienda.
- [ ] Cerrar sesión e iniciar sesión de nuevo con esa cuenta funciona.
- [ ] Entrar a `/tienda` sin sesión redirige al login.
- [ ] La tienda muestra cartas y funcionan los filtros, el orden y la paginación.
- [ ] El detalle de una carta muestra estadísticas y vendedor.
- [ ] Guardar una carta en favoritos la deja en "Mis favoritos"; **tras recargar sigue ahí**.
- [ ] Publicar una carta la deja en "Mis publicaciones"; **tras recargar sigue ahí**.
- [ ] Editar una publicación guarda el cambio.
- [ ] Enviar un mensaje a un vendedor muestra el aviso de envío.
- [ ] Editar el perfil (nombre) guarda el cambio.
- [ ] Recargar una ruta interna (por ejemplo `/tienda`) no da error 404.

### Qué entregar

Según el enunciado, la entrega del hito es **el link en producción de la aplicación cliente**: https://futstore-two.vercel.app. En el README del repositorio queda también el link de la API.

---

## Si algo falla

| Síntoma | Causa probable | Solución |
|---------|----------------|----------|
| La página carga pero no aparecen cartas, y en la consola del navegador hay un error de **CORS** | `CORS_ORIGIN` no coincide con la URL del frontend | En Render → *Environment*, pon exactamente la URL de Vercel, sin `/` al final, y guarda. Varias URLs se separan con coma |
| El pie de la página sigue diciendo "Modo demostración" | No se hizo el redeploy, o falta alguna variable `VITE_` | Revisa las dos variables en Vercel y vuelve a hacer **Redeploy** |
| `/api/health` responde `"database":"sin conexión"` | `DATABASE_URL` mal copiada | Pégala de nuevo desde Neon, completa y sin espacios |
| El despliegue en Render falla con "Falta la variable JWT_SECRET" | Se creó el servicio a mano sin esa variable | Agrégala en *Environment* |
| La primera carga tarda un minuto | La API gratuita estaba dormida | Es normal; espera. La app muestra un aviso mientras tanto |
| Después de recrear el servicio en Render, la sesión se cierra | Cambió `JWT_SECRET` y los tokens antiguos dejaron de valer | Vuelve a iniciar sesión |
| Las cuentas de ejemplo (`demo@futstore.cl`) existen en producción | Vienen con los datos de ejemplo | Es esperado. Puedes usarlas para probar |

## Plataformas alternativas

El enunciado menciona Netlify y Render como ejemplos. El frontend también funciona en **Netlify**: incluye la regla de rutas en `frontend/public/_redirects`. Configura **Base directory** `frontend`, **Build command** `npm run build`, **Publish directory** `dist`, y las mismas dos variables `VITE_`.
