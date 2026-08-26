# External Integrations

**Analysis Date:** 2026-08-25

## APIs & External Services

**Routing & Maps:**
- ArcGIS Routes API - Route calculation and optimization for tourism navigation
  - SDK/Client: Direct fetch requests via proxy at `backend/src/modules/rutas/rutas.arcgis.js`
  - Auth: `ARCGIS_API_KEY` (API key) OR `ARCGIS_CLIENT_ID` + `ARCGIS_CLIENT_SECRET` (OAuth client_credentials)
  - Endpoints:
    - Routes: `https://route-api.arcgis.com/arcgis/rest/services/World/Route/NAServer/Route_World`
    - Matrix: `https://route-api.arcgis.com/arcgis/rest/services/World/OriginDestinationCostMatrix/NAServer/OriginDestinationCostMatrix_World`
  - Token refresh: Cached OAuth tokens renewed with 5-minute margin to expiration
  - Modes: Walking (4.5 km/h), Bicycle (15 km/h via walking network), Vehicle
  - Cache: Database cache with configurable TTL (default 24 hours); entries purged daily at 3:15 AM

- ArcGIS Basemap Styles API - Vector tile styling for live navigation maps
  - Consumed by: `frontend/src/planeacion/ui/MapaNavegacionVivo.jsx`
  - Endpoint: `https://basemapstyles-api.arcgis.com/arcgis/rest/services/styles/v2/styles/arcgis/navigation`
  - Auth: Token passed as query parameter (domain-restricted key from VITE_API_URL)
  - Fallback: CARTO vector basemap (`https://basemaps.cartocdn.com/gl/voyager-gl-style/style.json`) when ArcGIS unavailable

- OpenStreetMap Tile Layer - Backup basemap for static maps
  - Provider: CARTO light_all tiles (`https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png`)
  - Attribution: Required by CARTO and OSM licenses (auto-displayed by Leaflet)
  - Fallback URL on IGAC layer failure (previous URL was broken — 404)

## Data Storage

**Databases:**
- MySQL 5.7+ / 8.0+
  - Connection: Via `DATABASE_URL` environment variable
  - Client: @prisma/client 5.22.0 (ORM)
  - Schema: `backend/prisma/schema.prisma` (Prisma format)
  - Preview features: Full-text search indices for sites and events
  - Timezone: All dates stored in UTC, served in America/Bogota
  - Startup check: Health query (`SELECT 1`) on `backend/src/server.js:22`

**File Storage:**
- **Local Filesystem (default):**
  - Path: `./almacen` (configurable via `ALMACENAMIENTO_RUTA`)
  - Quota: 10 GB (configurable via `ALMACENAMIENTO_CUOTA_GB`)
  - Public URL prefix: `/almacen` (served by Express static middleware)
  - File organization: `{carpeta}/{YYYY-MM}/{nombre-slug}-{random-suffix}.{ext}`
  - Managed by: `backend/src/shared/lib/almacenamiento.js`

- **AWS S3 (optional):**
  - Enabled via: `ALMACENAMIENTO=s3` environment variable
  - Config: `S3_BUCKET`, `S3_REGION`, `S3_CLAVE`, `S3_SECRETO`, `S3_URL_PUBLICA`
  - Abstraction: Single interface allows switching providers without changing modules

**Caching:**
- Route calculations: In-memory database cache with hourly limits (30 requests per session)
- Basemap tokens: In-memory cache per page load, shared across map component instances
- Static files: Browser cache headers set to 30 days immutable for `/almacen/*`
- Expired route cache entries: Auto-purged daily at 3:15 AM

## Authentication & Identity

**Auth Provider:**
- Custom JWT-based system
- Implementation:
  - Access tokens: Short-lived (default 15 minutes), stored in memory (not localStorage)
  - Refresh tokens: Long-lived (default 7 days), httpOnly secure cookies
  - Admin account: Single-user with email/password stored in database (bcryptjs hashed)
  - Session recovery: Cookie-based refresh on page load (`frontend/src/compartido/datos/api.js:45`)
  - Institutional domain filtering: `DOMINIO_CORREO_INSTITUCIONAL` (default itagui.gov.co)

**Token Management:**
- Location of implementation: `backend/src/modules/auth/`
- JWT secrets: Validated at startup to ensure production uses 32+ character secrets
- Secret separation: Access and refresh tokens use different keys
- Automatic refresh: Frontend transparently renews access token on 401 response
- Session expiration: Triggers re-authentication flow with clear messaging

## Monitoring & Observability

**Error Tracking:**
- Not detected

**Logs:**
- Framework: Custom logger at `backend/src/shared/lib/logger.js`
- Approach: Console output with structured logging for startup, requests, errors
- Special modes:
  - Simulated email mode: Prints sent emails to console with embedded links when SMTP not configured
  - Network failures: Logged with full error context (stack trace visible in development)

**Audit Trail:**
- Automatic audit middleware: `backend/src/shared/middleware/auditoria.js`
- Coverage: All requests to `/api/admin/*` endpoints
- Task scheduling: Daily tasks log their execution (PQRS deadline recalculation at 00:30, cache purges at 3:15/3:30 AM)

## CI/CD & Deployment

**Hosting:**
- Not detected (portable to any Node.js-capable server)

**CI Pipeline:**
- Not detected (no GitHub Actions, GitLab CI, or similar configured)

**Scripts:**
- Backend:
  - `npm run dev` - Development server with auto-reload (`--watch`)
  - `npm run start` - Production server
  - `npm run prisma:migrar` - Run pending migrations
  - `npm run db:preparar` - Deploy migrations + seed database
  - `npm test` - Run test suite (Node.js native test runner)

- Frontend:
  - `npm run dev` - Vite dev server (strict port 5173, auto-open)
  - `npm run build` - Production bundle
  - `npm run preview` - Preview production build locally
  - `npm run assets` - Verify asset references
  - `npm run humo` - Smoke test script

## Environment Configuration

**Required env vars:**
- `DATABASE_URL` - MySQL connection (no default, process exits if missing)
- `JWT_SECRETO` - Minimum 16 chars (32+ in production)
- `JWT_SECRETO_REFRESCO` - Minimum 16 chars, must differ from access token secret

**Optional env vars with defaults:**
- `NODE_ENV` - development (local), test (testing), production (deployed)
- `PUERTO` - 4000
- `ZONA_HORARIA` - America/Bogota
- `ORIGEN_FRONTEND` - http://localhost:5173
- `URL_PORTAL` - http://localhost:5173
- `URL_API` - http://localhost:4000
- `ARCGIS_API_KEY` - Empty (routes degrade to straight line if missing)
- `ARCGIS_CLIENT_ID` / `ARCGIS_CLIENT_SECRET` - Alternative to API key for OAuth
- `ARCGIS_REFERER` - Optional (required for some OAuth configurations)
- `ALMACENAMIENTO` - local (s3 alternative)
- `ALMACENAMIENTO_RUTA` - ./almacen
- `SMTP_HOST` - Empty (email prints to console if not set)
- `SMTP_USUARIO` / `SMTP_CONTRASENA` - Optional if SMTP_HOST configured

**Secrets location:**
- `.env` file (Git-ignored, not committed)
- Example template: `.env.example` (shows all variables with sample values)
- Production check: Process refuses to start if secrets are default/example values in production mode

## Webhooks & Callbacks

**Incoming:**
- Not detected

**Outgoing:**
- Email notifications: Transactional emails sent via nodemailer (`backend/src/shared/lib/correo.js`)
  - PQRS radicación confirmation emails
  - Password reset links
  - Admin alerts (e.g., mobility notifications via `CORREO_MOVILIDAD`)
  - Fallback: Console output in development (prints email content + extracted links)

## Security & Access Control

**API Security:**
- CORS: Configurable origin whitelist (default localhost:5173) at `backend/src/app.js:39`
- Rate limiting: General request throttling applied to `/api` (`express-rate-limit` 7.4.1)
- Session limit: Max 30 route calculations per user per hour to limit ArcGIS credit usage
- Helmet middleware: Security headers (CSP disabled to allow frontend rendering)
- Trust proxy: Set to 1 (behind reverse proxy; `req.ip` correctly extracted)

**Secrets Management:**
- Admin password: Hashed with bcryptjs before storage
- JWT secrets: Validated to 32+ chars in production (process exits otherwise)
- ArcGIS API key: Server-side only; never exposed to client
- ArcGIS mapbase key: Domain-restricted (only works from configured domain)
- Mapbase token: Requested by frontend, cached per page load, expired tokens silently retried

## Data Retention & Cleanup

**Cache Expiration:**
- Route cache entries: Purged daily at 3:15 AM based on `ARCGIS_CACHE_HORAS` (default 24 hours)
- Visit plans: Purged daily at 3:30 AM (only relevant for their specific date)
- PQRS deadlines: Recalculated daily at 00:30 AM Colombia time (backup run on server startup)

**User Sessions:**
- Access tokens: 15 minutes (after expiry, refresh token prompts re-login)
- Refresh token cookies: 7 days (configurable via `JWT_REFRESCO_EXPIRA_DIAS`)
- Anonymous session ID: Persists for analytics tracking (stored client-side)

---

*Integration audit: 2026-08-25*
