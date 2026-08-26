<!-- refreshed: 2026-08-25 -->
# Architecture

**Analysis Date:** 2026-08-25

## System Overview

```text
┌─────────────────────────────────────────────────────────────────────────────┐
│                           Frontend (React + Vite)                            │
│  Feature-based organization: sitios, planeacion, recorridos, navegacion…      │
│                  `frontend/src/[feature]/{datos,ui,estilos}`                 │
├──────────────────┬─────────────────────────────┬────────────────────────────┤
│  Pages/Features  │    Shared Components        │    Maps & Navigation       │
│  (UI Layer)      │    `compartido/`             │    Leaflet + MapLibre GL   │
│  `sitios/ui/`    │  (`ui/`, `datos/`)          │    `Mapa.jsx` (Leaflet)    │
│  `planeacion/ui` │                              │   `MapaNavegacionVivo.jsx` │
│  `navegacion/ui` │                              │   (MapLibre GL)            │
└────────┬─────────┴────────────┬─────────────────┴──────────┬─────────────────┘
         │                       │                             │
         │                       │                             │
         ▼                       ▼                             ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│                         React Context + Hooks Layer                           │
│   `PortalContexto.jsx` (config, auth), `NavegacionContexto.jsx` (live GPS)   │
│   `MiRecorridoContexto.jsx` (visit planning), Module-local context providers  │
└─────────────────┬────────────────────────────────────────────────────────────┘
                  │
                  ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│              Frontend HTTP Client (Feature-scoped Data Fetching)              │
│   `sitios/datos/sitios.js`, `planeacion/datos/planeacion.js`, etc.           │
│  POST /api/rutas/calcular → real routes via ArcGIS proxy                     │
│  POST /api/rutas/recalcular → live navigation recalc                         │
│  GET /api/sitios → site inventory                                             │
│  GET /api/eventos, /api/recorridos → event/route data                        │
└─────────────────┬────────────────────────────────────────────────────────────┘
                  │ (HTTP + REST)
                  ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│           Backend (Express + Prisma, Node.js modules)                         │
│                    `/api/*` endpoints organized by domain                     │
│                  `backend/src/modules/` (16+ feature modules)                 │
├───────────────┬──────────────┬────────────────┬──────────┬──────────────────┤
│   Inventory   │   Agenda     │   Navigation   │ Citizens │ Admin & Analytics │
│               │              │                │          │                   │
│ /api/sitios   │ /api/eventos │ /api/rutas     │ /api/pqrs│ /api/admin/*     │
│ /api/mapa     │ /api/recorrido│ /api/planif.  │ /api/sol.│ /api/estadis.   │
│ /api/categorias│ /api/galeria │                │          │ /api/informes   │
│ /api/alojamiento│ /api/conoce │ ArcGIS proxy:  │          │ /api/auditoria  │
│ /api/gastronomia│              │ `rutas.arcgis.js` (cache)│ /api/usuarios   │
│                │              │ Rate limit: 30/hr/session│ /api/media      │
│                │              │ Fallback: straight line  │ /api/buscador   │
└────────┬───────┴──────┬───────┴────────┬───────┴──────┬──┴──────────┬───────┘
         │              │                │              │             │
         ▼              ▼                ▼              ▼             ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│                      Database (MySQL via Prisma ORM)                          │
│  Sitios, Eventos, Recorridos, Usuarios, PQRS, Solicitudes, Auditoría, etc.   │
│                    `backend/prisma/schema.prisma`                             │
└──────────────────────────────────────────────────────────────────────────────┘
         │
         ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│              External Services & Cross-Cutting Concerns                       │
│  ArcGIS (routing only via proxy, never in browser)                            │
│  OpenStreetMap (fallback tile layer)                                          │
│  Email: Nodemailer (PQRS, confirmations)                                      │
│  File Storage: Multer + Sharp for images                                      │
│  JWT Auth: jsonwebtoken for admin panel sessions                              │
└──────────────────────────────────────────────────────────────────────────────┘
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

**Overall:** Modular monolith (backend) + feature-scoped SPA (frontend)

**Key Characteristics:**
- **Feature modules** organize both backend (routes, controller, service, repository, validators) and frontend (UI components, data fetchers, styles)
- **API-first design**: Frontend is pure client-side; all data flows through REST endpoints
- **Map strategy**: Leaflet (static maps, informational) + MapLibre GL (live navigation with 3D bearing/pitch)
- **Proxy-based integrations**: ArcGIS routing never exposed to browser; backend normalizes responses to neutral coordinate format
- **Authentication**: JWT tokens for admin panel; public pages have no auth
- **Rate limiting**: Route calculations limited to 30/hour per session to control ArcGIS credits
- **Context-based state**: React Context for portal-wide config and live navigation; local useState for component-level UI

## Layers

**Presentation (Frontend):**
- Purpose: Render pages, handle user interaction, display maps
- Location: `frontend/src/`
- Contains: React components (`.jsx`), styles (`.css`), local data fetchers (`.js`)
- Depends on: Backend API, Browser APIs (geolocation, local storage)
- Used by: End users via browser

**Service Layer (Frontend Data):**
- Purpose: Fetch from backend, format requests, cache responses locally
- Location: `frontend/src/[feature]/datos/*.js` (e.g., `sitios/datos/sitios.js`)
- Contains: Functions that POST/GET to API endpoints
- Depends on: Backend `/api/*` routes
- Used by: UI components via `useEffect` + `useState`

**API Layer (Backend):**
- Purpose: Route requests, validate input, coordinate service layer
- Location: `backend/src/modules/[feature]/[feature].routes.js` (routing), `.controller.js` (request handling)
- Contains: Express routers, middleware chains (auth, validation, rate-limit)
- Depends on: Service layer, validators
- Used by: Frontend HTTP client, admin panel

**Business Logic (Backend):**
- Purpose: Core domain logic, calculations, integrations
- Location: `backend/src/modules/[feature]/[feature].service.js`
- Contains: Route calculations (ArcGIS proxy), optimization algorithms, rules (e.g., PQRS deadlines)
- Depends on: Repository layer, external APIs
- Used by: Controllers

**Persistence (Backend):**
- Purpose: Database queries
- Location: `backend/src/modules/[feature]/[feature].repository.js`
- Contains: Prisma queries (find, create, update, delete, transactions)
- Depends on: Prisma Client, schema
- Used by: Service layer

**Cross-Cutting (Backend):**
- Purpose: Shared utilities and middleware
- Location: `backend/src/shared/middleware/`, `backend/src/shared/lib/`, `backend/src/shared/utils/`
- Contains: Authentication, rate limits, error handling, logging, database connection
- Used by: All modules

## Data Flow

### Primary Request Path: View Sites

1. User navigates to `/sitios` (`frontend/src/sitios/ui/Explorador.jsx`) (entry point)
2. `Explorador` calls `cargarSitios()` from `sitios/datos/sitios.js` in `useEffect`
3. Frontend HTTP: `GET /api/sitios?categoria=&filtro=` (with query parameters)
4. Backend routing: `sitios.routes.js` → `sitios.controller.js` → `sitios.service.js` → `sitios.repository.js`
5. `sitios.repository.js` queries Prisma: `prisma.sitio.findMany()` with filters, pagination
6. MySQL returns site records
7. Backend normalizes response: arrays of `{ id, nombre, slug, lat, lng, color, icono, imagenPrincipal, … }`
8. Frontend receives JSON, stores in component state
9. `TileSitio.jsx` renders each site as a card with image, title, category badge
10. **Complete**: Sites grid displayed, clickable tiles link to `/sitios/:slug`

### Live Navigation Flow: Start Route with GPS

1. User in `/mi-recorrido` clicks "Empezar navegación" → `MiRecorridoContexto` dispatches `{ tipo: 'INICIAR' }`
2. `NavegacionContexto` (provider):
   - Asks for geolocation permission (modal in `PanelNavegacion.jsx`)
   - On accept: `navigator.geolocation.watchPosition()` begins tracking
   - Calls `POST /api/rutas/calcular` with `{ origenLat, origenLng, destinoId, modo: 'PIE' }`
3. Backend `rutas.controller.calcular()` → `rutas.service.calcularRuta()` → `rutas.arcgis.js`:
   - Fetches ArcGIS routing (with API key from `.env`—never exposed)
   - Translates response to `{ geometria: [[lng,lat],…], distanciaMetros, duracionSegundos, indicaciones, … }`
   - Caches in Redis-like memory (see `rutas.repository.js`)
4. Frontend receives route; `NavegacionContexto` updates state: `{ ruta, tramos, destino, estado: 'en-marcha' }`
5. `MapaNavegacionVivo.jsx` renders:
   - Map center: user's current GPS position (blue dot with accuracy halo, `MarcadorUsuario`)
   - Polyline: route geometry (`TrazadoRuta`, `useCallback` to avoid re-render every GPS tick)
   - Bearing: map rotates to match user's heading (MapLibre GL bearing property)
   - Instruction overlay: current step from `indicaciones[index]`
6. Every GPS tick (~1/sec):
   - `watchPosition` callback → `vigilante.current` (ref, not state, to skip renders)
   - `calcularProgreso()`: distance to destination, remaining time
   - If user strays >50m or >30sec off route: auto-recalc with `POST /api/rutas/recalcular`
   - If within 200m of destination: transition to arrival state
7. **Complete**: Live directions with automatic re-routing on deviation

### Planning & Optimization: Save a Multi-Stop Visit

1. User builds itinerary in `PlaneaVisita.jsx`: selects 3+ sites from checkboxes
2. Clicks "Ver mi ruta optimizada" → calls `POST /api/rutas/optimizar`:
   - Request: `{ sitios: [siteId1, siteId2, siteId3] }`
   - Backend `rutas.service.optimizar()` → calls `rutas.orden.js` algorithm (TSP variant)
   - Returns: `{ orden: [2, 1, 3], distancia, duracion }` (reordered for shortest path)
3. Frontend `MiRecorridoContexto` stores optimized order
4. User clicks "Guardar mi recorrido" → `POST /api/planificador/guardar`:
   - Request: `{ sitios: reorderedArray, nombre?, descripcion? }`
   - Backend creates `Plan` record in database (expires after 24 hours)
   - Returns: `{ codigo: 'ABC123' }` shareable code
5. User shares link `/mi-recorrido/ABC123`; friend opens link, backend loads the saved plan
6. Friend clicks "Empezar" → navigates as in flow #2 above

**State Management:**
- **Portal-wide**: `PortalContexto` (config, auth user, language)
- **Live navigation**: `NavegacionContexto` (position, route, instruction, error state)
- **Visit planning**: `MiRecorridoContexto` (selected sites, optimized order, saved plan code)
- **Module-local**: Each feature module's `Explorador`, `Ficha`, `DetailPage` use `useState` + fetch from data functions

## Key Abstractions

**Module Structure:**
- Purpose: Encapsulate a domain (sites, events, routes, users)
- Examples: `backend/src/modules/sitios/`, `backend/src/modules/rutas/`
- Pattern: Each module has `routes`, `controller`, `service`, `repository`, `validators` (backend); frontend has `ui`, `datos`, `estilos`

**Map Types:**
- **Static/Informational** (`Mapa.jsx` + Leaflet): Site list map, gallery locations (doesn't need 3D rotation; 42 KB)
- **Location Picker** (Leaflet + click handler): Choose start point if geolocation denied
- **Sites Map** (`MapaSitios.jsx`): All sites with markers, Leaflet with category-colored pins
- **Route/Navigation Map** (`MapaNavegacionVivo.jsx` + MapLibre GL): Live navigation with bearing-aware rotation, heading pitch; 200 KB
- **Plan/Itinerary Map**: Multi-stop route with waypoints numbered

**Route Normalization:**
- Purpose: Decouple frontend from ArcGIS response format; allow switching map providers later
- Pattern: Backend translates `{ routeGeometry: { paths: [[x,y],…] }, … }` → `{ geometria: [[lng,lat],…], … }`
- Benefit: Frontend works with neutral `[lng,lat]` arrays; `Leaflet`, `MapLibre`, or any future provider can consume the same format

**Validators (Zod):**
- Purpose: Ensure request shape before it reaches service layer
- Pattern: Each module defines `validators.js` with Zod schemas (e.g., `esquemaCalcular`, `esquemaRecorrido`)
- Used by: Middleware `validar()` on each route; rejects with 400 if mismatch

## Entry Points

**Backend:**
- Location: `backend/src/server.js`
- Triggers: `npm run dev` or `npm start`
- Responsibilities: Database connection, service startup (email, cache), task scheduling (PQRS deadline calc, cache purge), graceful shutdown

**Frontend:**
- Location: `frontend/src/main.jsx` (Vite root) → `App.jsx` (route tree)
- Triggers: `npm run dev` or build via `npm run build`
- Responsibilities: Mount React root, initialize context providers, set up route tree

**Key Route Handlers (Backend):**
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

**What happens:** If the route calculation SDK were imported client-side, the API key would need to travel in the page source or localStorage.

**Why it's wrong:** ArcGIS API keys are expensive per-use (routing charges credits). Exposing it invites abuse, and rotating requires redeploying the frontend.

**Do this instead:** Backend proxy routes all requests through `rutas.arcgis.js` with the key stored in `.env`. Frontend calls `/api/rutas/calcular` with just the origin/destination; backend handles the ArcGIS call and caches results (documented in `RECOMENDACION-MAPAS.md`).

### Anti-Pattern: Using ArcGIS SDK for Rendering Maps

**What happens:** Adding `@arcgis/core` (~1 MB minified) just to display sites and draw a line.

**Why it's wrong:** Leaflet + Leaflet plugins together are ~42 KB and handle all needed operations (markers, polylines, tile layers, zoom). ArcGIS SDK brings WebGL, 3D terrain, and complex state—overkill for a 2D navigation marker and a polyline.

**Do this instead:** Use Leaflet for static/informational maps (`Mapa.jsx`), MapLibre GL only for live navigation (which needs bearing-aware rotation and heading pitch to match the user's facing direction). Both consume generic tile URLs (ArcGIS tiles from a public endpoint or OpenStreetMap).

### Anti-Pattern: Storing Route Geometry Directly from ArcGIS Response

**What happens:** Frontend receives a Polyline object and tries to render it as-is.

**Why it's wrong:** ArcGIS returns proprietary formats (e.g., encoded polylines, spatial reference metadata). Switching providers requires frontend rewrites.

**Do this instead:** Backend translates ArcGIS response to a neutral array of `[lng, lat]` coordinates. Frontend sees only that array and a plain `{ distanciaMetros, duracionSegundos, indicaciones }` object. Any provider (HERE, Mapbox, OpenRouteService) can then feed the same format.

### Anti-Pattern: Calculating Routes on Every GPS Tick

**What happens:** Watching position every 1-2 seconds but calling `/api/rutas/recalcular` each time.

**Why it's wrong:** Wastes ArcGIS credits, causes jittery instructions, slams the database with writes.

**Do this instead:** Track position in a `useRef` (no render); only call recalc if deviation exceeds both 50m AND 30 seconds (see `NavegacionContexto` logic). Changes to instruction only fire when `progresoDe()` returns a different index, not on every GPS event.

### Anti-Pattern: Full Page Reload on Map Zoom

**What happens:** Every zoom/pan triggers a re-fetch of visible sites.

**Why it's wrong:** Sluggish UX, unnecessary API calls; users expect smooth panning.

**Do this instead:** Load sites once on mount; use Leaflet markers with clustering (not implemented yet but trivial to add). Only paginate/load-more when user scrolls sidebar list or applies new filter.

## Error Handling

**Strategy:** Fail fast, log detail, return JSON error codes

**Patterns:**
- **Validation errors** (400): Zod schema mismatch; response includes field-level detail
- **Authentication errors** (401): Missing/invalid JWT; response suggests login link
- **Permission errors** (403): Valid token but user lacks admin role for the route
- **Not found** (404): Resource doesn't exist; specific error message (site, event, user)
- **Rate limit** (429): Exceeded rate limit (30 routes/hour); response includes retry-after header
- **Server errors** (500): Unhandled exception; logged with stack trace; response is generic "internal server error"
- **Async errors**: Wrapped by `asinc()` utility (see `shared/utils/asincrono.js`); catches thrown/rejected promises, passes to error middleware

Error responses follow this shape:
```json
{
  "error": "Campo email inválido",
  "codigo": "VALIDACION_FALLIDA",
  "detalles": { "email": ["Email inválido"] }
}
```

## Cross-Cutting Concerns

**Logging:** Winston logger at `backend/src/shared/lib/logger.js`; logs level, timestamp, message, optional context

**Validation:** Zod schemas in each module's `validators.js`; middleware `validar()` applies before controller

**Authentication:** JWT tokens for admin panel only (see `Auth.module`); public pages require no token. Token includes `{ sub: userId, rol }`, expires after 24h

**Rate Limiting:**
- General: 100 req/min per IP (see `limiteGeneral`)
- Routes: 30 req/hour per session (see `limiteRutas`)

**Database transactions:** Used in PQRS deadline recalc (atomic update of multiple records); see `recalcularPlazos()` in `pqrs.tareas.js`

---

*Architecture analysis: 2026-08-25*
