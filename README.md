# Canchas Rosario

Aplicación web full stack para consultar **canchas de pádel y clubes** de Rosario y alrededores. Cualquier visitante puede buscar canchas por precio, superficie, tipo de paredes y techo, y ver los clubes con sus servicios. Los administradores gestionan los datos desde un panel privado, y los usuarios registrados pueden hacerle preguntas a un asistente con IA que consulta la base de datos.

Trabajo Práctico Final de **Metodologías y Desarrollos Web** (UAI, turno mañana, 2026).

## Enlaces

| | URL |
|---|---|
| Frontend | https://canchas-rosario.onrender.com |
| Backend (API) | https://canchas-rosario-api.onrender.com/api |
| Documentación de la API (Swagger 2.0) | https://canchas-rosario.onrender.com/api/docs |

> El backend usa el plan gratuito de Render: si estuvo inactivo, la primera carga puede tardar unos 50 segundos.

## Usuarios de prueba

| Rol | Email | Contraseña |
|---|---|---|
| admin | admin@canchas.com | `Admin1234` |
| user | user@canchas.com | `User12345` |

## Integrantes

| Integrante | Modelos a cargo | Requisitos opcionales |
|---|---|---|
| Jerónimo Laborda | Canchas y Clubes | Paginación, login con Google, panel de sesiones y permisos, agente LLM, Swagger 2.0, imágenes en Cloudflare R2 |

## Funcionalidades

**Vista pública**
- Listado de canchas con búsqueda, filtros (club, techada, superficie), orden por precio y paginación.
- Detalle de cada cancha con su plano dibujado según la superficie, las paredes y el techo, y su foto si tiene.
- Listado y detalle de clubes, con sus canchas, servicios y teléfono.

**Cuentas y roles**
- Registro e inicio de sesión con email y contraseña, GitHub o Google (Better Auth).
- Todo usuario nuevo recibe el rol `user`, que solo puede consultar. El rol `admin` puede crear, editar y eliminar.
- Las rutas privadas redirigen al inicio de sesión si no hay sesión, y a "Sin permisos" si el rol no alcanza.

**Panel de administración** (`/admin`, solo admin)
- ABM de canchas y de clubes con formularios validados y subida de fotos.
- Baja lógica (el registro deja de verse en la vista pública y se puede reactivar) y baja física (se borra de la base), ambas con modal de confirmación.
- Gestión de usuarios: cambio de rol y consulta o revocación de sesiones activas.

**Asistente con IA**
- Chat para usuarios logueados, hecho con LangChain y Google Gemini. Responde preguntas como *"¿qué canchas techadas hay por menos de $16.000?"* usando herramientas que consultan MongoDB; nunca inventa datos.

## Modelos de datos

### Cancha — `/api/canchas`

| Campo | Tipo | Validación |
|---|---|---|
| `nombre` | texto | 3 a 80 caracteres |
| `club` | referencia a Club | id de un club activo |
| `precioPorHora` | número | mayor a 0 |
| `techada` | booleano | por defecto `false` |
| `superficie` | texto (enum) | `cesped-sintetico` o `cemento` |
| `paredes` | texto (enum) | `blindex` o `muro` |
| `fechaInauguracion` | fecha | hasta un año en el futuro |
| `imagenUrl` | texto | URL pública en Cloudflare R2 (opcional) |
| `activo` | booleano | baja lógica |

### Club — `/api/clubes`

| Campo | Tipo | Validación |
|---|---|---|
| `nombre` | texto | 3 a 80 caracteres, único |
| `direccion` | texto | 5 a 120 caracteres |
| `telefono` | texto | 6 a 20 caracteres: números, espacios, `+`, `-` o paréntesis |
| `fechaApertura` | fecha | no puede ser futura |
| `estacionamiento` | booleano | por defecto `false` |
| `vestuarios` | booleano | por defecto `false` |
| `imagenUrl` | texto | URL pública en Cloudflare R2 (opcional) |
| `activo` | booleano | baja lógica |

Dar de baja un club oculta también sus canchas de la vista pública. Un club solo se puede eliminar definitivamente si no tiene canchas asociadas (si las tiene, responde `409`).

## API

La especificación completa está en **`/api/docs`** (Swagger UI) y en `/api/docs.json`.

| Método | Ruta | Rol | Descripción |
|---|---|---|---|
| GET | `/api/canchas` | público | Listado paginado (`page`, `limit`, `q`, `club`, `techada`, `superficie`, `precioMax`, `orden`; `estado` solo admin) |
| GET | `/api/canchas/:id` | público | Detalle |
| POST | `/api/canchas` | admin | Crear (`201`) |
| PUT / PATCH | `/api/canchas/:id` | admin | Modificar; `{ "activo": true }` reactiva |
| DELETE | `/api/canchas/:id` | admin | Baja lógica (`200`) |
| DELETE | `/api/canchas/:id?permanente=true` | admin | Baja física (`204`) |
| GET | `/api/clubes` | público | Listado paginado (`page`, `limit`, `q`, `estacionamiento`, `orden`; `estado` solo admin) |
| GET | `/api/clubes/:id` | público | Detalle |
| POST | `/api/clubes` | admin | Crear (`201`) |
| PUT / PATCH | `/api/clubes/:id` | admin | Modificar; `{ "activo": true }` reactiva |
| DELETE | `/api/clubes/:id` | admin | Baja lógica (`200`) |
| DELETE | `/api/clubes/:id?permanente=true` | admin | Baja física (`204`, o `409` si tiene canchas) |
| POST | `/api/uploads` | admin | Sube una imagen a R2 y devuelve su URL |
| POST | `/api/agente` | user o admin | Pregunta al asistente |
| GET | `/api/me` | user o admin | Usuario de la sesión |
| * | `/api/auth/*` | — | Better Auth: registro, login, logout, sesión y administración de usuarios |

**Códigos de estado:** `201` creado · `204` eliminado · `400` datos inválidos (con `detalles: [{ campo, mensaje }]`) · `401` sin sesión · `403` sin permisos · `404` inexistente · `409` conflicto · `429` demasiadas consultas al asistente.

## Stack y arquitectura

| Capa | Tecnología |
|---|---|
| Backend | Node.js, Express 5, TypeScript, Mongoose, Zod |
| Base de datos | MongoDB Atlas |
| Autenticación | Better Auth (email y contraseña, GitHub, Google, plugin `admin`) |
| Frontend | React 19, Vite, TypeScript, React Router, React Hook Form, Zod |
| Estado global | Redux Toolkit y RTK Query |
| Imágenes | Cloudflare R2 (API compatible con S3) |
| Asistente | LangChain y Google Gemini |
| Documentación | Swagger 2.0 con swagger-ui-express |
| Despliegue | Render (Web Service y Static Site) |

```
Navegador ──► Frontend (Render Static Site)
                 │  /api/* (rewrite, mismo dominio: cookies de sesión first-party)
                 ▼
              Backend Express ──► MongoDB Atlas
                 │                   ▲
                 ├── Better Auth ────┘ (usuarios, sesiones, cuentas)
                 ├── Cloudflare R2 (fotos; en Mongo solo se guarda la URL)
                 └── Google Gemini (asistente con herramientas que consultan Mongo)
```

**Backend.** Cada request pasa por `ruta → middlewares → controlador → modelo`:
- `routes/`: define método, path y qué middlewares aplica.
- `middlewares/`: `authMiddleware` (401 sin sesión), `requireRole("admin")` (403), `validateBody` y `validateQuery` (400 con Zod), `validateId` (404 si el id no es válido).
- `controllers/`: lógica de cada operación (filtros, paginación, bajas).
- `models/`: esquemas de Mongoose.

**Frontend.** Las páginas usan hooks de RTK Query (`useGetCanchasQuery`, `useCreateClubMutation`…) definidos en `store/api.ts`. Cada mutación invalida sus *tags*, así el panel y la vista pública se actualizan solos después de crear, editar o eliminar. El store también guarda la conversación con el asistente y los avisos (toasts). La sesión se obtiene con `useSession()` de Better Auth y se mantiene al recargar.

```
backend/src/
  controllers/   canchas, clubes, uploads, agente
  docs/          especificación Swagger 2.0
  lib/           env, conexión a Mongo, Better Auth, R2, agente LLM
  middlewares/   auth, validación, rate limit, errores
  models/        Cancha, Club
  routes/        rutas de la API
  schemas/       esquemas Zod
  scripts/       seed de usuarios y datos de ejemplo
frontend/src/
  components/    Navbar, ProtectedRoute, ConfirmModal, formularios, chat, subida de imágenes…
  pages/         vistas públicas y de administración
  schemas/       esquemas Zod de formularios
  store/         Redux: api (RTK Query), chat, toasts
```

## Cómo correrlo en local

**Requisitos:** Node.js 20.19 o superior y una base de MongoDB (por ejemplo, un cluster gratuito de MongoDB Atlas).

```bash
# 1. Backend
cd backend
cp .env.example .env      # completar los valores (ver tabla abajo)
npm install
npm run seed              # crea los usuarios de prueba y los datos de ejemplo
npm run dev               # http://localhost:3000

# 2. Frontend (en otra terminal)
cd frontend
cp .env.example .env      # opcional
npm install
npm run dev               # http://localhost:5173 (Vite redirige /api al backend)
```

`npm run seed -- --reset` borra los clubes y las canchas y vuelve a cargar los ejemplos (los usuarios se mantienen).

### Variables de entorno

**Backend (`backend/.env`)**

| Variable | Obligatoria | Descripción |
|---|---|---|
| `PORT` | no | Puerto del servidor (por defecto 3000) |
| `MONGODB_URI` | sí | Cadena de conexión de MongoDB Atlas |
| `BETTER_AUTH_SECRET` | sí | Secreto aleatorio para firmar sesiones |
| `BETTER_AUTH_URL` | sí | URL pública por la que entra el navegador: **la del frontend** |
| `FRONTEND_URL` | sí | Origen del frontend (CORS y orígenes de confianza) |
| `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET` | no | OAuth App de GitHub. Callback: `<BETTER_AUTH_URL>/api/auth/callback/github` |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | no | Cliente OAuth de Google. Redirect URI: `<BETTER_AUTH_URL>/api/auth/callback/google` |
| `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`, `R2_PUBLIC_URL` | no | Cloudflare R2. Sin ellas, la subida de imágenes responde 503 |
| `GEMINI_API_KEY` | no | Key de Google AI Studio. Sin ella, el asistente responde 503 |
| `GEMINI_MODEL` | no | Modelo de Gemini (por defecto `gemini-3.5-flash-lite`, que en el plan gratuito permite 500 consultas por día) |
| `DNS_SERVERS` | no | DNS para resolver `mongodb+srv` (por defecto `8.8.8.8,1.1.1.1`; `system` usa el del sistema) |
| `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`, `SEED_USER_EMAIL`, `SEED_USER_PASSWORD` | para el seed | Usuarios de prueba |

**Frontend (`frontend/.env`)**

| Variable | Descripción |
|---|---|
| `VITE_ENABLE_GOOGLE` | `true` para mostrar el botón "Continuar con Google" |

## Despliegue en Render

**Backend (Web Service):** root directory `backend`, build `npm install && npm run build`, start `npm start`, con las variables del backend. `BETTER_AUTH_URL` y `FRONTEND_URL` apuntan al frontend.

**Frontend (Static Site):** root directory `frontend`, build `npm install && npm run build`, publish directory `dist`, variable `VITE_ENABLE_GOOGLE=true`, y estas reglas en *Redirects/Rewrites*, en este orden:

| Source | Destination | Action |
|---|---|---|
| `/api/*` | `https://canchas-rosario-api.onrender.com/api/*` | Rewrite |
| `/*` | `/index.html` | Rewrite |

El frontend nunca llama al backend por su URL: todo pasa por `/api` en el mismo dominio, así las cookies de sesión son *first-party* y no hace falta configurar CORS con cookies cruzadas. Las URLs de callback de GitHub y Google usan el dominio del frontend.

**MongoDB Atlas:** en *Network Access* permitir `0.0.0.0/0`, porque Render no tiene IP fija en el plan gratuito.

**Cloudflare R2:** crear un bucket, habilitar el acceso público (dominio `r2.dev`) y generar un API token con permiso de lectura y escritura sobre ese bucket.

## Flujo de trabajo

- `main` está protegida: todo cambio entra por Pull Request con descripción de qué se hizo y cómo verificarlo.
- Commits chicos con prefijos (`feat:`, `fix:`, `docs:`, `chore:`…).
- Ningún secreto en el repositorio: `git log --all -- "*.env"` no devuelve resultados.
