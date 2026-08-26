<!-- GSD:project-start source:PROJECT.md -->

## Project

**Turismo Itagüí (Semillero)**

Portal turístico del municipio de Itagüí (proyecto de semillero/incubadora académica): catálogo de sitios turísticos, calendario de eventos y navegación GPS en tiempo real turn-by-turn vía ArcGIS/MapLibre (con fallback OSRM y mapas estáticos en Leaflet). Backend modular en Express + Prisma, frontend en React.

**Core Value:** Un visitante puede llegar a un sitio turístico de Itagüí siguiendo indicaciones de navegación en vivo confiables — sin que la cámara pierda el rumbo, sin que el GPS falle en silencio.

### Constraints

- **Timeline**: Demo en vivo el 2026-08-26 — ventana de horas, no días. La prioridad es que nada se rompa en vivo, no cobertura exhaustiva.
- **Tech stack**: React 18 + `maplibre-gl`/`react-map-gl` para navegación viva, Leaflet para mapas estáticos, backend Express + Prisma — no se cambia de stack en este milestone.
- **Dependencia externa**: El routing de ArcGIS depende de crédito/API key configurada para desarrollo; sin key de producción las rutas degradan a aproximadas (comportamiento esperado y aceptado — debe verse bien, no ocultarse).
- **Validación**: Debe probarse en dispositivo real (celular) caminando y en vehículo, no solo en emulador/escritorio.

<!-- GSD:project-end -->

<!-- GSD:stack-start source:codebase/STACK.md -->

## Technology Stack

## Languages

- JavaScript (ES2020+) - Backend (Node.js) and frontend (React)
- TypeScript - Not used; pure JavaScript with JSDoc comments
- CSS - Styling (portal uses custom CSS with design tokens)
- SQL - MySQL queries via Prisma ORM

## Runtime

- Node.js (LTS recommended based on `.env.example`)
- Browser (modern: Chrome, Firefox, Safari, Edge)
- npm
- Lockfile: `package-lock.json` present in both `backend/` and `frontend/`

## Frameworks

- Express 4.21.1 - REST API server (`backend/src/app.js`)
- React 18.3.1 - Frontend UI library (`frontend/src/app/`)
- React Router 6.26.2 - Client-side routing
- Leaflet 1.9.4 - Static map rendering with tile layers (`frontend/src/compartido/ui/Mapa.jsx`)
- MapLibre GL 5.24.0 - 3D vector map for live navigation (`frontend/src/planeacion/ui/MapaNavegacionVivo.jsx`)
- React Leaflet 4.2.1 - React bindings for Leaflet
- React Map GL 8.1.2 - React bindings for MapLibre GL
- Vite 5.4.8 - Frontend bundler and dev server (`frontend/vite.config.js`)
- @vitejs/plugin-react 4.3.1 - React support for Vite

## Key Dependencies

- @prisma/client 5.22.0 - ORM for MySQL database operations (`backend/src/shared/lib/prisma.js`)
- bcryptjs 2.4.3 - Password hashing for admin accounts
- jsonwebtoken 9.0.2 - JWT token generation and validation for sessions
- express-rate-limit 7.4.1 - Request throttling (30 routes/hour limit per session)
- helmet 8.0.0 - Security headers (CORS policy, CSP disabled for frontend rendering)
- cors 2.8.5 - Cross-Origin Resource Sharing configuration (`backend/src/app.js:39`)
- compression 1.7.5 - gzip compression for API responses
- dotenv 16.4.5 - Environment variable management
- cookie-parser 1.4.7 - HTTP-only cookie parsing for refresh tokens
- zod 3.23.8 - Environment validation schema (`backend/src/config/index.js:13`)
- multer 2.2.0 - File upload middleware
- sharp 0.33.5 - Image processing and optimization
- exceljs 4.4.0 - Excel export for analytics/reports
- pdfkit 0.15.1 - PDF generation for documents
- date-fns 4.1.0 - Date manipulation
- date-fns-tz 3.2.0 - Timezone handling (hardcoded to America/Bogota in config)
- nodemailer 6.9.16 - Transactional email sending

## Configuration

- Configuration loaded and validated at startup from `.env` using Zod schema (`backend/src/config/index.js`)
- Separate secrets for JWT access token and refresh token (must differ in production)
- API key separation: ArcGIS routes key (server-only), ArcGIS mapbase key (domain-restricted, sent to browser)
- `DATABASE_URL` - MySQL connection string (required)
- `JWT_SECRETO` - Access token secret (min 16 chars, 32+ in production)
- `JWT_SECRETO_REFRESCO` - Refresh token secret (min 16 chars, must differ from access)
- `NODE_ENV` - development, test, or production
- `PUERTO` - Server port (default 4000)
- `ZONA_HORARIA` - America/Bogota (hardcoded default)
- `ORIGEN_FRONTEND` - CORS origin (default http://localhost:5173)
- `ARCGIS_API_KEY` - Optional; enables routing (leaves offline if not set)
- `SMTP_HOST` - Optional; SMTP server for email (prints to console if not set)
- `ALMACENAMIENTO` - local or s3
- Frontend: Vite config at `frontend/vite.config.js`
- Backend: Node.js native ESM (no build step required)
- Entry points:

## Platform Requirements

- Node.js (latest LTS or current)
- npm 9+
- MySQL 5.7+ or 8.0+
- Port 4000 available (backend)
- Port 5173 available (frontend, with `strictPort: true` in Vite config)
- Deployment target: Linux server (or Windows with Node.js)
- MySQL database (production instance)
- S3 or local filesystem for file storage
- SMTP server for transactional email (or console fallback)
- HTTPS URLs required (`URL_PORTAL` and `URL_API` must use https:// in production)
- HTTP-only secure cookies enforced in production

<!-- GSD:stack-end -->

<!-- GSD:conventions-start source:CONVENTIONS.md -->

## Conventions

## Naming Patterns

- Backend modules: `[nombre].[tipo].js` (e.g., `auth.controller.js`, `auth.service.js`, `auth.repository.js`)
- Frontend components: PascalCase `.jsx` (e.g., `Acceso.jsx`, `Icon.jsx`)
- Frontend data/hooks: camelCase `.jsx` or `.js` (e.g., `SesionContexto.jsx`, `useConsulta.js`, `api.js`)
- Test files: `[nombre].test.js` (e.g., `contenido.test.js`, `rutas.test.js`)
- Shared utilities: kebab-case `.js` (e.g., `verificar-assets.mjs`)
- Backend: camelCase for utility functions, verbos (iniciarSesion, guardarUsuario, validarDatos)
- React components: PascalCase
- Hooks: camelCase, prefixed with `use` (e.g., `useConsulta`, `useSesion`, `usePortal`)
- Exported constants: SCREAMING_SNAKE_CASE (e.g., `LIMITE_FUERZA_BRUTA`, `MINIMO_VISIBLE_MS`)
- Internal constants: camelCase or SCREAMING_SNAKE_CASE by scope (e.g., `RONDAS = 12`, `NIVELES = {...}`)
- Entire codebase uses **Spanish naming** for domain concepts:
- Prefer descriptive names: `hashContrasena` not `pwd`, `nombreCompleto` not `name`
- Function parameters: Spanish (e.g., `async function iniciarSesion({ correo, contrasena, ip })`)
- Zod schemas exported as `esquema[Nombre]` (e.g., `esquemaGuardar`, `esquemaSuscribir`, `esquemaToken`)
- Error codes: SCREAMING_SNAKE_CASE, Spanish (e.g., `CREDENCIALES_INVALIDAS`, `NO_AUTENTICADO`, `SIN_PERMISO`)

## Code Style

- No ESLint/Prettier config detected — style determined by observed patterns
- **Spacing:** 2 spaces for indentation
- **Line length:** No strict limit observed; comments wrap at ~80 chars
- **Semicolons:** Used consistently in backend and test files; some frontend components omit them
- **Arrow functions:** Preferred for inline callbacks and utils
- **Comments:** Block comments (`/** ... */`) for file headers; inline (`//`) for logic clarification
- **Imports:** One per line, grouped (external libs, config, modules, lib, specific)
- No `.eslintrc` or linting config detected
- Backend relies on code review and conventions
- Frontend (React) relies on React conventions only
- Comment hint in `errores.js` line 64: `/* eslint-disable-next-line no-unused-vars */` suggests history of ESLint but not currently active

## Import Organization

- Frontend uses `@/` for src-root imports (e.g., `@/compartido/ui/ImageSlot.jsx`)
- Configured in `jsconfig.json`

## Error Handling

- **Backend:** All domain errors extend `ErrorApp` from `backend/src/shared/errors/index.js`
- **Frontend:** 
- Backend uses Zod validators in `[module].validators.js`
- Schemas prefixed `esquema*`
- Validation happens at middleware layer before controller
- Frontend validates forms via controlled inputs and manual checks

## Logging

- `logger.depuracion(mensaje, datos)` — verbose debug info
- `logger.info(mensaje, datos)` — normal operation
- `logger.aviso(mensaje, datos)` — warnings
- `logger.error(mensaje, datos)` — error events
- Development: human-readable format with color, timestamp, and JSON data
- Production: single JSON line per event (for centralized log collection)
- Errors logged with stack trace in non-production; generic message in production
- Audit trail: User ID and IP logged for sensitive operations
- Example: `logger.error('No se pudo arrancar el servidor', { detalle: error.message, pila: error.stack })`
- Uses `console` (no custom logger)
- Development: console.log, console.warn for debugging
- No production logging configuration observed

## Comments

- Every exported function/constant has JSDoc block
- Every module has file-level header explaining purpose
- Inline comments clarify "why" not "what" (code should be obvious)
- Comments in Spanish throughout (matching domain language)
- Complex algorithms (route optimization, cache logic) have step-by-step explanation
- Used consistently in backend modules
- Example from `auth.service.js`:
- Frontend uses simpler JSDoc for hooks:

## Function Design

- Controllers: 1-15 lines (translate HTTP to service)
- Services: 10-50 lines (business logic, may call repository)
- Repositories: 5-20 lines (direct DB queries via Prisma)
- No functions appear to exceed 100 lines significantly
- Prefer destructuring objects over positional args: `{ correo, contrasena, ip = null }`
- Provide defaults for optional params
- Backend routes receive `(req, res, next)` standard; extract validated data via `req.validado`
- Services return meaningful objects: `{ usuario, acceso, refresco }`
- Repositories return Prisma query results directly
- Controllers never return—they call `res.json()` or `next(error)`
- React components return JSX; hooks return state + setters or derived data

## Module Design

- Each module exports specific functions/components, not namespace
- Example: `export async function login(req, res) { ... }`
- Barrel files (`index.js`) aggregate only when needed (e.g., `backend/src/modules/index.js` mounts all routes)
- Used in backend to centralize route mounting (`backend/src/modules/index.js`)
- Used in frontend sparingly—most imports reference specific files
- Not used for re-exporting errors (import directly from `backend/src/shared/errors/index.js`)
- Backend modules follow strict layer pattern: `[name].controller.js`, `[name].service.js`, `[name].repository.js`, `[name].validators.js`, `[name].routes.js`
- Frontend modules group by feature: `administracion/`, `sitios/`, `planeacion/`
- Shared code in `backend/src/shared/` (lib + middleware + errors)
- Request validators wrap `req.validado.cuerpo`, `req.validado.parametros`, `req.validado.consulta`
- Authentication middleware attaches `req.usuario` with decoded JWT
- Audit middleware auto-logs admin endpoints

<!-- GSD:conventions-end -->

<!-- GSD:architecture-start source:ARCHITECTURE.md -->

## Architecture

## System Overview

```text

```

## Component Responsibilities

| Component | Responsibility | File |
|-----------|----------------|------|
| **Mapa** (Leaflet) | Render real map with tile layers, markers, polylines | `frontend/src/compartido/ui/Mapa.jsx` |
| **MapaNavegacionVivo** (MapLibre GL) | Live navigation map w/ bearing/pitch, real-time bearing-aware rotation | `frontend/src/planeacion/ui/MapaNavegacionVivo.jsx` |
| **NavegacionContexto** | GPS tracking, route recalc, waypoint detection | `frontend/src/planeacion/datos/NavegacionContexto.jsx` |
| **Routes Proxy** | Translate ArcGIS routes to neutral [lng,lat] format, cache management | `backend/src/modules/rutas/rutas.arcgis.js` |
| **Sitios Module** | Site inventory (CRUD), search, filtering, quality checks | `backend/src/modules/sitios/` |
| **Planificador** | Visit planning, route optimization, save visit plans | `backend/src/modules/planificador/` |
| **Auth Module** | Admin authentication, JWT tokens, password reset | `backend/src/modules/auth/` |
| **PQRS Module** | Citizen petitions, complaints, tracking, deadlines | `backend/src/modules/pqrs/` |
| **Auditoria** | Track admin actions, login attempts, changes | `backend/src/modules/auditoria/` |
| **PortalContexto** | Global config, theme, language, user session | `frontend/src/compartido/datos/PortalContexto.jsx` |
| **Shared UI** | Reusable form fields, cards, layouts | `frontend/src/compartido/ui/` |

## Pattern Overview

- **Feature modules** organize both backend (routes, controller, service, repository, validators) and frontend (UI components, data fetchers, styles)
- **API-first design**: Frontend is pure client-side; all data flows through REST endpoints
- **Map strategy**: Leaflet (static maps, informational) + MapLibre GL (live navigation with 3D bearing/pitch)
- **Proxy-based integrations**: ArcGIS routing never exposed to browser; backend normalizes responses to neutral coordinate format
- **Authentication**: JWT tokens for admin panel; public pages have no auth
- **Rate limiting**: Route calculations limited to 30/hour per session to control ArcGIS credits
- **Context-based state**: React Context for portal-wide config and live navigation; local useState for component-level UI

## Layers

- Purpose: Render pages, handle user interaction, display maps
- Location: `frontend/src/`
- Contains: React components (`.jsx`), styles (`.css`), local data fetchers (`.js`)
- Depends on: Backend API, Browser APIs (geolocation, local storage)
- Used by: End users via browser
- Purpose: Fetch from backend, format requests, cache responses locally
- Location: `frontend/src/[feature]/datos/*.js` (e.g., `sitios/datos/sitios.js`)
- Contains: Functions that POST/GET to API endpoints
- Depends on: Backend `/api/*` routes
- Used by: UI components via `useEffect` + `useState`
- Purpose: Route requests, validate input, coordinate service layer
- Location: `backend/src/modules/[feature]/[feature].routes.js` (routing), `.controller.js` (request handling)
- Contains: Express routers, middleware chains (auth, validation, rate-limit)
- Depends on: Service layer, validators
- Used by: Frontend HTTP client, admin panel
- Purpose: Core domain logic, calculations, integrations
- Location: `backend/src/modules/[feature]/[feature].service.js`
- Contains: Route calculations (ArcGIS proxy), optimization algorithms, rules (e.g., PQRS deadlines)
- Depends on: Repository layer, external APIs
- Used by: Controllers
- Purpose: Database queries
- Location: `backend/src/modules/[feature]/[feature].repository.js`
- Contains: Prisma queries (find, create, update, delete, transactions)
- Depends on: Prisma Client, schema
- Used by: Service layer
- Purpose: Shared utilities and middleware
- Location: `backend/src/shared/middleware/`, `backend/src/shared/lib/`, `backend/src/shared/utils/`
- Contains: Authentication, rate limits, error handling, logging, database connection
- Used by: All modules

## Data Flow

### Primary Request Path: View Sites

### Live Navigation Flow: Start Route with GPS

### Planning & Optimization: Save a Multi-Stop Visit

- **Portal-wide**: `PortalContexto` (config, auth user, language)
- **Live navigation**: `NavegacionContexto` (position, route, instruction, error state)
- **Visit planning**: `MiRecorridoContexto` (selected sites, optimized order, saved plan code)
- **Module-local**: Each feature module's `Explorador`, `Ficha`, `DetailPage` use `useState` + fetch from data functions

## Key Abstractions

- Purpose: Encapsulate a domain (sites, events, routes, users)
- Examples: `backend/src/modules/sitios/`, `backend/src/modules/rutas/`
- Pattern: Each module has `routes`, `controller`, `service`, `repository`, `validators` (backend); frontend has `ui`, `datos`, `estilos`
- **Static/Informational** (`Mapa.jsx` + Leaflet): Site list map, gallery locations (doesn't need 3D rotation; 42 KB)
- **Location Picker** (Leaflet + click handler): Choose start point if geolocation denied
- **Sites Map** (`MapaSitios.jsx`): All sites with markers, Leaflet with category-colored pins
- **Route/Navigation Map** (`MapaNavegacionVivo.jsx` + MapLibre GL): Live navigation with bearing-aware rotation, heading pitch; 200 KB
- **Plan/Itinerary Map**: Multi-stop route with waypoints numbered
- Purpose: Decouple frontend from ArcGIS response format; allow switching map providers later
- Pattern: Backend translates `{ routeGeometry: { paths: [[x,y],…] }, … }` → `{ geometria: [[lng,lat],…], … }`
- Benefit: Frontend works with neutral `[lng,lat]` arrays; `Leaflet`, `MapLibre`, or any future provider can consume the same format
- Purpose: Ensure request shape before it reaches service layer
- Pattern: Each module defines `validators.js` with Zod schemas (e.g., `esquemaCalcular`, `esquemaRecorrido`)
- Used by: Middleware `validar()` on each route; rejects with 400 if mismatch

## Entry Points

- Location: `backend/src/server.js`
- Triggers: `npm run dev` or `npm start`
- Responsibilities: Database connection, service startup (email, cache), task scheduling (PQRS deadline calc, cache purge), graceful shutdown
- Location: `frontend/src/main.jsx` (Vite root) → `App.jsx` (route tree)
- Triggers: `npm run dev` or build via `npm run build`
- Responsibilities: Mount React root, initialize context providers, set up route tree
- `app.js`: Mounts middleware stack (helmet, CORS, auth), mounts all modules via `montarModulos()`
- `modules/index.js`: Central registry of all API routes; shows entire API surface in one file

## Architectural Constraints

- **Threading:** Node.js single-threaded event loop; Worker threads used only for CPU-intensive image processing (`sharp`)
- **Global state:** Prisma Client is a singleton (`backend/src/shared/lib/prisma.js`); connection pooled, reused across requests
- **Circular imports:** Avoided by strict layer separation: controller → service → repository (no backlinks)
- **Request payloads:** Limited to 1 MB JSON (see `express.json({ limit: '1mb' })` in `app.js`)
- **File uploads:** Multer + Sharp for images; stored locally under `almacen/` or S3-compatible provider (config-driven)
- **Session state:** No sticky sessions; backend is stateless except for in-memory cache of routes (ok to be lost; recalc on miss)
- **Map instances:** Leaflet and MapLibre GL both run in browser; backend never renders maps (backend is API-only)
- **Coordinate system:** All coordinates are WGS 84 (EPSG:4326), stored and transmitted as `{ lat, lng }` or `[lng, lat]` (documented per context)

## Anti-Patterns

### Anti-Pattern: Exposing ArcGIS API Key to Browser

### Anti-Pattern: Using ArcGIS SDK for Rendering Maps

### Anti-Pattern: Storing Route Geometry Directly from ArcGIS Response

### Anti-Pattern: Calculating Routes on Every GPS Tick

### Anti-Pattern: Full Page Reload on Map Zoom

## Error Handling

- **Validation errors** (400): Zod schema mismatch; response includes field-level detail
- **Authentication errors** (401): Missing/invalid JWT; response suggests login link
- **Permission errors** (403): Valid token but user lacks admin role for the route
- **Not found** (404): Resource doesn't exist; specific error message (site, event, user)
- **Rate limit** (429): Exceeded rate limit (30 routes/hour); response includes retry-after header
- **Server errors** (500): Unhandled exception; logged with stack trace; response is generic "internal server error"
- **Async errors**: Wrapped by `asinc()` utility (see `shared/utils/asincrono.js`); catches thrown/rejected promises, passes to error middleware

```json

```

## Cross-Cutting Concerns

- General: 100 req/min per IP (see `limiteGeneral`)
- Routes: 30 req/hour per session (see `limiteRutas`)

<!-- GSD:architecture-end -->

<!-- GSD:skills-start source:skills/ -->

## Project Skills

No project skills found. Add skills to any of: `.claude/skills/`, `.agents/skills/`, `.cursor/skills/`, `.github/skills/`, or `.codex/skills/` with a `SKILL.md` index file.
<!-- GSD:skills-end -->

<!-- GSD:workflow-start source:GSD defaults -->

## GSD Workflow Enforcement

Before using Edit, Write, or other file-changing tools, start work through a GSD command so planning artifacts and execution context stay in sync.

Use these entry points:

- `/gsd-quick` for small fixes, doc updates, and ad-hoc tasks
- `/gsd-debug` for investigation and bug fixing
- `/gsd-execute-phase` for planned phase work

Do not make direct repo edits outside a GSD workflow unless the user explicitly asks to bypass it.
<!-- GSD:workflow-end -->

<!-- GSD:profile-start -->

## Developer Profile

> Profile not yet configured. Run `/gsd-profile-user` to generate your developer profile.
> This section is managed by `generate-claude-profile` -- do not edit manually.
<!-- GSD:profile-end -->
