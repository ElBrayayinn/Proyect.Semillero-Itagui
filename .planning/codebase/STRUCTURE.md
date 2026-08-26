# Codebase Structure

**Analysis Date:** 2026-08-25

## Directory Layout

```
semillero/
├── backend/                          # Node.js Express API
│   ├── src/
│   │   ├── server.js                # Bootstrap: checks DB, starts server, handles signals
│   │   ├── app.js                   # Express app: middleware stack, module mounting
│   │   ├── config/
│   │   │   └── index.js             # Environment variables, app config (puerto, entorno, etc.)
│   │   ├── modules/                 # Feature modules (16+ domains)
│   │   │   ├── auth/                # Admin authentication (JWT, password reset)
│   │   │   ├── sitios/              # Site inventory (CRUD, quality rules)
│   │   │   ├── eventos/             # Events/agenda (create, list, calendar)
│   │   │   ├── recorridos/          # Pre-planned routes (cultural, gastronomic, etc.)
│   │   │   ├── rutas/               # Route calculations (ArcGIS proxy, cache, optimization)
│   │   │   ├── planificador/        # Visit planner (save plans, route optimization)
│   │   │   ├── categorias/          # Site categories (manage taxonomy)
│   │   │   ├── busqueda/            # Full-text search (Prisma FULLTEXT on sitios/eventos)
│   │   │   ├── analitica/           # Analytics (views, searches, route starts/completions)
│   │   │   ├── pqrs/                # Citizen petitions/complaints (with legal deadlines)
│   │   │   ├── solicitudes/         # Site registration requests (verification workflow)
│   │   │   ├── boletin/             # Newsletter (subscribe, unsubscribe, mailing)
│   │   │   ├── galeria/             # Image gallery (crowdsourced photos)
│   │   │   ├── conoce/              # "Know Itagüí" content (city facts, history)
│   │   │   ├── portada/             # Homepage (featured sites, events)
│   │   │   ├── configuracion/       # Portal config (map layers, theme, contact info)
│   │   │   ├── panel/               # Admin dashboard (summary, user links)
│   │   │   ├── usuarios/            # Admin user management (roles, permissions)
│   │   │   ├── auditoria/           # Audit log viewer (admin actions, logins)
│   │   │   ├── media/               # File upload/processing (images, videos)
│   │   │   ├── resenas/             # User reviews (moderation)
│   │   │   ├── estadisticas/        # Statistics (traffic, engagement)
│   │   │   ├── informes/            # Report generation (PDF, Excel)
│   │   │   ├── seo/                 # SEO metadata (sitemap, robots.txt)
│   │   │   └── index.js             # Routes registry (mounts all modules under /api)
│   │   └── shared/
│   │       ├── middleware/          # Express middleware
│   │       │   ├── autenticacion.js # JWT verification for admin routes
│   │       │   ├── validar.js       # Zod schema validation (query, body, params)
│   │       │   ├── limites.js       # Rate limiting (100/min general, 30/hr routes)
│   │       │   ├── errores.js       # 404, 500 error handlers
│   │       │   ├── auditoria.js     # Logs admin actions to audit table
│   │       │   ├── permisos.js      # Role-based access control (ADMIN, EDITOR, etc.)
│   │       │   ├── mantenimiento.js # Maintenance mode toggle
│   │       │   └── subidas.js       # Multer configuration for file uploads
│   │       ├── lib/
│   │       │   ├── prisma.js        # Prisma Client singleton, connection pooling
│   │       │   ├── logger.js        # Winston logger (info, warn, error)
│   │       │   ├── almacenamiento.js# File storage (local or S3-compatible)
│   │       │   ├── correo.js        # Nodemailer (SMTP setup, verification)
│   │       │   └── programador.js   # Task scheduler (daily cleanup, cache purge)
│   │       └── utils/
│   │           ├── asincrono.js     # Try-catch wrapper for Express async handlers
│   │           ├── errores.js       # Custom error classes (ValidationError, NotFoundError)
│   │           └── fechas.js        # Date formatting (UTC → America/Bogota timezone)
│   ├── prisma/
│   │   ├── schema.prisma            # Database schema (models, enums, relations)
│   │   ├── seed.js                  # Database seeding (initial categories, test data)
│   │   ├── migrations/              # Prisma migration history (version control for schema)
│   │   └── datos/                   # Seed data files (categories, demo sites)
│   ├── almacen/                     # Local file storage (images, uploads)
│   ├── test/                        # Unit tests (Node native test runner)
│   ├── package.json                 # Dependencies (Express, Prisma, bcrypt, JWT, etc.)
│   └── .env.example                 # Environment variable template (DATABASE_URL, ARCGIS_API_KEY, etc.)
│
├── frontend/                        # React + Vite SPA
│   ├── src/
│   │   ├── main.jsx                # Vite entry point (mounts React root)
│   │   ├── App.jsx                 # Route tree (React Router, all pages/features)
│   │   ├── app/                    # App configuration (future: shared app-level logic)
│   │   ├── [feature]/              # Feature modules (organized by domain, not by type)
│   │   │   ├── sitios/             # Sites: explorer, ficha, map, list
│   │   │   │   ├── ui/
│   │   │   │   │   ├── Explorador.jsx     # Site grid/list page
│   │   │   │   │   ├── FichaSitio.jsx     # Single site detail page
│   │   │   │   │   ├── MapaSitios.jsx     # Sites on a map
│   │   │   │   │   └── TileSitio.jsx      # Reusable site card component
│   │   │   │   ├── datos/
│   │   │   │   │   └── sitios.js          # Fetch functions (getSitios, getSitio, searchSitios)
│   │   │   │   └── estilos/
│   │   │   │       ├── explorador.css
│   │   │   │       ├── ficha-sitio.css
│   │   │   │       └── mapa-sitios.css
│   │   │   ├── planeacion/         # Visit planner: choose sites, optimize, save, navigate
│   │   │   │   ├── ui/
│   │   │   │   │   ├── PlaneaVisita.jsx      # Itinerary builder
│   │   │   │   │   ├── MiRecorrido.jsx       # Active/saved route viewer
│   │   │   │   │   ├── MapaNavegacionVivo.jsx# Live navigation map (MapLibre GL)
│   │   │   │   │   ├── PanelNavegacion.jsx   # Left-side navigation panel
│   │   │   │   │   └── BuscarPlan.jsx        # Search saved itineraries by code
│   │   │   │   ├── datos/
│   │   │   │   │   ├── planeacion.js         # Fetch: save/load plans, get matrix
│   │   │   │   │   ├── NavegacionContexto.jsx# GPS tracking, route recalc logic
│   │   │   │   │   ├── MiRecorridoContexto.jsx# Selected sites, optimized order
│   │   │   │   │   └── navegacion-viva.js    # Core algorithms (deviation detection, ETA, progress)
│   │   │   │   └── estilos/
│   │   │   │       ├── mapa-navegacion.css
│   │   │   │       ├── navegacion-viva.css
│   │   │   │       └── planea-visita.css
│   │   │   ├── recorridos/         # Pre-planned routes (tours offered by city)
│   │   │   │   ├── ui/
│   │   │   │   │   ├── ListaRecorridos.jsx
│   │   │   │   │   └── DetalleRecorrido.jsx
│   │   │   │   ├── datos/
│   │   │   │   │   └── recorridos.js
│   │   │   │   └── estilos/
│   │   │   ├── eventos/ (agenda)  # Events: calendar, detail page
│   │   │   │   ├── ui/
│   │   │   │   │   ├── Agenda.jsx
│   │   │   │   │   └── DetalleEvento.jsx
│   │   │   │   ├── datos/
│   │   │   │   │   └── eventos.js
│   │   │   │   └── estilos/
│   │   │   ├── ciudad/             # City info: history, gallery
│   │   │   │   ├── ui/
│   │   │   │   │   ├── ConoceItagui.jsx  # "Know Itagüí" page
│   │   │   │   │   └── Galeria.jsx       # User-submitted photos
│   │   │   │   ├── datos/
│   │   │   │   └── estilos/
│   │   │   ├── alojamiento/        # Sleeping & dining: filtered list
│   │   │   │   ├── ui/
│   │   │   │   │   └── DormirYComer.jsx
│   │   │   │   ├── datos/
│   │   │   │   └── estilos/
│   │   │   ├── busqueda/           # Full-text search (sites + events)
│   │   │   │   ├── ui/
│   │   │   │   │   └── Buscar.jsx
│   │   │   │   ├── datos/
│   │   │   │   │   └── busqueda.js
│   │   │   │   └── estilos/
│   │   │   ├── tramites/           # Citizen forms: register site, contact, check status
│   │   │   │   ├── ui/
│   │   │   │   │   ├── RegistrarSitio.jsx
│   │   │   │   │   ├── Contacto.jsx
│   │   │   │   │   ├── Confirmacion.jsx
│   │   │   │   │   └── ConsultarTramite.jsx
│   │   │   │   ├── datos/
│   │   │   │   └── estilos/
│   │   │   ├── portada/            # Homepage
│   │   │   │   ├── ui/
│   │   │   │   │   └── Portada.jsx
│   │   │   │   ├── datos/
│   │   │   │   └── estilos/
│   │   │   ├── administracion/     # Admin panel (auth, dashboard, editors)
│   │   │   │   ├── ui/
│   │   │   │   │   ├── Acceso.jsx              # Login page
│   │   │   │   │   ├── Recuperar.jsx           # Password reset request
│   │   │   │   │   ├── NuevaContrasena.jsx     # Password reset form (token-based)
│   │   │   │   │   ├── Resumen.jsx             # Admin dashboard (stats, links)
│   │   │   │   │   ├── SitiosAdmin.jsx         # Site editor (CRUD)
│   │   │   │   │   ├── EditorSitio.jsx         # Site form (coordinates, photos, details)
│   │   │   │   │   ├── EventosAdmin.jsx        # Event editor
│   │   │   │   │   ├── EditorEvento.jsx        # Event form (date, category)
│   │   │   │   │   ├── RecorridosAdmin.jsx     # Route editor
│   │   │   │   │   ├── Solicitudes.jsx         # Site registration requests (verify)
│   │   │   │   │   ├── Verificacion.jsx        # Request approval form
│   │   │   │   │   ├── Pqrs.jsx                # Petition inbox
│   │   │   │   │   ├── DetallePqrs.jsx         # Petition detail (respond, deadline tracker)
│   │   │   │   │   ├── Multimedia.jsx          # Media library (manage uploads)
│   │   │   │   │   ├── Moderacion.jsx          # Review user comments/reviews
│   │   │   │   │   ├── Usuarios.jsx            # User management (roles, invite)
│   │   │   │   │   ├── Estadisticas.jsx        # Analytics dashboard
│   │   │   │   │   ├── Configuracion.jsx       # Portal settings (map layers, email, etc.)
│   │   │   │   │   ├── Auditoria.jsx           # Audit log viewer
│   │   │   │   │   ├── Contenido.jsx           # Content editor (pages, banners)
│   │   │   │   │   ├── MiCuenta.jsx            # Current user profile
│   │   │   │   │   ├── Anuncios.jsx            # Homepage announcements
│   │   │   │   │   └── LayoutAdmin.jsx         # Layout wrapper (navbar, sidebar)
│   │   │   │   ├── datos/
│   │   │   │   │   └── administracion.js
│   │   │   │   └── estilos/
│   │   │   ├── navegacion/         # App navigation (header, footer, layout)
│   │   │   │   ├── ui/
│   │   │   │   │   ├── LayoutPublico.jsx
│   │   │   │   │   ├── LayoutAdmin.jsx
│   │   │   │   │   ├── Encabezado.jsx
│   │   │   │   │   ├── PiePagina.jsx
│   │   │   │   │   ├── MenuCompleto.jsx
│   │   │   │   │   └── MapaDelSitio.jsx
│   │   │   │   ├── datos/
│   │   │   │   └── estilos/
│   │   │   ├── compartido/          # Reusable components (not feature-specific)
│   │   │   │   ├── ui/
│   │   │   │   │   ├── Mapa.jsx                 # Leaflet map component (static/informational)
│   │   │   │   │   ├── ControlesZoom.jsx       # Zoom/location buttons
│   │   │   │   │   ├── Icon.jsx                 # SVG icon library (pin, navigation, category icons)
│   │   │   │   │   ├── ImageSlot.jsx            # Responsive image wrapper
│   │   │   │   │   ├── CampoFecha.jsx           # Date input (native + validation)
│   │   │   │   │   ├── CampoHora.jsx            # Time input
│   │   │   │   │   ├── Casilla.jsx              # Checkbox
│   │   │   │   │   ├── Desplegable.jsx          # Select dropdown
│   │   │   │   │   ├── Estrellas.jsx            # Rating stars
│   │   │   │   │   ├── BannerCta.jsx            # Call-to-action banner
│   │   │   │   │   ├── HeroFoto.jsx             # Full-width hero image
│   │   │   │   │   ├── SubnavFicha.jsx          # Sub-navigation in ficha pages
│   │   │   │   │   ├── DesplazarArriba.jsx      # Scroll-to-top button
│   │   │   │   │   └── BajaBoletin.jsx          # Newsletter unsubscribe
│   │   │   │   ├── datos/
│   │   │   │   │   ├── PortalContexto.jsx       # Global config, auth, language
│   │   │   │   │   └── API.js                   # Base API client (fetch wrapper)
│   │   │   │   └── estilos/
│   │   │   │       ├── mapa.css                 # Leaflet customizations
│   │   │   │       ├── plano.css                # Map controls, markers, attribution
│   │   │   │       └── formas.css               # Form fields
│   │   │   ├── estados/            # State pages (loading, 404, error)
│   │   │   │   ├── ui/
│   │   │   │   │   ├── Carga.jsx
│   │   │   │   │   └── NoEncontrado.jsx
│   │   │   │   └── estilos/
│   │   │   └── sistema-diseno/      # Design system docs (component showcase)
│   │   │       ├── ui/
│   │   │       │   ├── FichaHeader.jsx     # Header component samples
│   │   │       │   ├── FichaSubnav.jsx     # Subnav samples
│   │   │       │   ├── FichaBuscador.jsx   # Search bar samples
│   │   │       │   └── IndicePantallas.jsx # Page index
│   │   │       └── estilos/
│   │   └── estilos/                # Global styles
│   │       ├── root.css            # CSS variables (colors, spacing, typography)
│   │       ├── reset.css           # Browser resets
│   │       ├── tipografia.css      # Font faces
│   │       └── utilidades.css      # Utility classes
│   ├── public/
│   │   ├── assets/                 # Static images, icons, fonts
│   │   ├── favicon.ico
│   │   └── index.html              # HTML shell (loaded by Vite)
│   ├── dist/                       # Build output (generated by `npm run build`)
│   ├── scripts/                    # Dev utilities
│   │   ├── verificar-assets.mjs    # Validate asset references
│   │   └── humo.mjs                # Smoke tests (end-to-end checks)
│   ├── package.json                # Dependencies (React, Leaflet, MapLibre GL, Vite)
│   └── vite.config.js              # Vite bundler config (@/ alias, port 5173)
│
├── .planning/                      # GSD planning documents (generated)
│   └── codebase/                   # Codebase analysis
│       ├── ARCHITECTURE.md         # Architecture, layers, data flow
│       ├── STRUCTURE.md            # This file — directory layout and conventions
│       ├── CONVENTIONS.md          # Code style, naming, patterns
│       ├── TESTING.md              # Test framework and patterns
│       ├── STACK.md                # Technology stack and versions
│       ├── INTEGRATIONS.md         # External services (ArcGIS, email, etc.)
│       └── CONCERNS.md             # Technical debt and known issues
│
├── RECOMENDACION-MAPAS.md          # Map architecture decision document
├── .gitignore                      # Git exclusions
└── README.md                       # Project overview
```

## Directory Purposes

**backend/src/modules/** - Each module is self-contained:
- `[module].routes.js` - Express Router with all endpoints
- `[module].controller.js` - Request handlers (validate input, call service, send response)
- `[module].service.js` - Business logic (calculations, integrations, rules)
- `[module].repository.js` - Database queries (Prisma)
- `[module].validators.js` - Zod schemas for input validation
- `.admin.routes.js`, `.admin.controller.js`, etc. - Separate admin-only versions (if applicable)

**backend/src/shared/** - Cross-cutting concerns:
- `middleware/` - Express middleware (auth, validation, rate limits, error handling)
- `lib/` - Singletons and services (Prisma, logger, mailer, file storage)
- `utils/` - Pure functions and helpers (async wrapper, error classes, date formatting)

**frontend/src/[feature]/** - Each feature module mirrors backend structure for UX clarity:
- `ui/` - React components (pages, reusable cards, modals)
- `datos/` - Data fetching functions and context providers
- `estilos/` - CSS for this feature (scoped by convention, not by CSS-in-JS)

**frontend/src/compartido/** - Truly shared (cross-feature):
- `ui/` - Generic form fields, layout wrappers, reusable cards
- `datos/` - Global context (auth, config), base API client
- `estilos/` - Global reset, typography, CSS variables

## Key File Locations

**Entry Points:**
- `backend/src/server.js` - Starts Express, checks DB, handles shutdown
- `frontend/src/main.jsx` - Mounts React root and PortalContexto provider
- `frontend/src/App.jsx` - Defines all public and admin routes

**Configuration:**
- `backend/src/config/index.js` - Loads from `.env` (database URL, API keys, port, etc.)
- `frontend/vite.config.js` - Vite bundler config, path aliases
- `backend/prisma/schema.prisma` - Database schema (models, enums, relations)

**Core Logic:**
- `backend/src/modules/rutas/` - Route calculations and ArcGIS proxy
- `backend/src/modules/sitios/` - Site inventory CRUD and quality rules
- `frontend/src/planeacion/datos/NavegacionContexto.jsx` - GPS tracking and live navigation
- `frontend/src/compartido/ui/Mapa.jsx` - Leaflet map component
- `frontend/src/planeacion/ui/MapaNavegacionVivo.jsx` - MapLibre GL live navigation map

**Testing:**
- `backend/test/` - Unit tests (Node native test runner)

**Build Output:**
- `frontend/dist/` - Generated HTML, CSS, JS bundle (git-ignored)
- `backend/almacen/` - Uploaded files (git-ignored)

## Naming Conventions

**Files:**
- Components: PascalCase + `.jsx` (e.g., `FichaSitio.jsx`, `MapaNavegacionVivo.jsx`)
- Utilities/helpers: camelCase + `.js` (e.g., `sitios.js`, `navegacion-viva.js`)
- Styles: kebab-case + `.css` (e.g., `ficha-sitio.css`, `mapa-navegacion.css`)
- Context providers: PascalCase + `Contexto.jsx` (e.g., `NavegacionContexto.jsx`)
- API modules: kebab-case + `.routes.js`, `.controller.js`, etc. (e.g., `sitios.routes.js`, `rutas.arcgis.js`)

**Directories:**
- Feature modules: lowercase, Spanish domain names (e.g., `sitios`, `planeacion`, `rutas`)
- Subdirectories within features: always `ui`, `datos`, `estilos` (consistent structure)
- Backend middleware/lib: lowercase, descriptive (e.g., `autenticacion.js`, `prisma.js`)

**Database & Models:**
- Model names: singular, Spanish, no accents (e.g., `Sitio`, `Evento`, `Usuario`)
- Fields: singular, lowercase, Spanish, no accents (e.g., `nombre`, `descripcion`, `latitude`, `longitude`)
- Enums: PascalCase (e.g., `EstadoPublicacion`, `TipoRecorrido`)
- Relationships: camelCase (e.g., `sitioId`, `usuarioCreador`)

**API Routes:**
- Plural resource names: `/api/sitios`, `/api/eventos`, `/api/usuarios`
- Actions on resources: `/api/sitios/:id`, `/api/sitios/:slug`
- Complex operations: `/api/rutas/calcular`, `/api/rutas/recalcular`, `/api/rutas/optimizar`
- Admin routes: `/api/admin/[resource]` (e.g., `/api/admin/sitios`, `/api/admin/usuarios`)

**React Components & Props:**
- Props: camelCase (e.g., `centro`, `zoom`, `cartografia`, `onClick`)
- State variables: camelCase (e.g., `sitios`, `isLoading`, `error`)
- Event handlers: `onEventName` (e.g., `onUbicacion`, `onClick`, `onChange`)
- Exported context: `Contexto` (internal), `useXxx` hooks for consumers

## Where to Add New Code

**New Feature (e.g., New Tourism Category):**
- **Backend model**: Add to `backend/prisma/schema.prisma`
- **Backend API**: Create `backend/src/modules/[feature]/` with routes, controller, service, repository, validators
- **Frontend pages**: Create `frontend/src/[feature]/{ui,datos,estilos}`
- **Routes**: Add to `App.jsx` (public) and/or `LayoutAdmin.jsx` (admin)

**New Component/Module (Reusable):**
- If feature-specific (e.g., site card): `frontend/src/[feature]/ui/[Component].jsx`
- If cross-feature (e.g., form field): `frontend/src/compartido/ui/[Component].jsx`
- Corresponding styles: co-located `.css` file in same directory

**Utilities/Helpers:**
- Backend pure functions: `backend/src/shared/utils/`
- Frontend data fetchers: `frontend/src/[feature]/datos/[fetcher].js`
- Frontend reusable functions: `frontend/src/compartido/datos/`

**Middleware/Services (Backend):**
- Middleware: `backend/src/shared/middleware/[concern].js`
- Singletons (logger, mailer, Prisma): `backend/src/shared/lib/`
- Scheduled tasks: `backend/src/modules/[module]/[module].tareas.js` (see `pqrs.tareas.js` example)

**Tests:**
- Backend unit tests: `backend/test/[module].test.js` (Node native test runner)
- Frontend tests: Not yet set up; use Vitest when needed

**Configuration:**
- Environment variables: `.env` (copy from `.env.example`)
- App config: `backend/src/config/index.js`
- Build config: `frontend/vite.config.js`

## Special Directories

**backend/almacen/:**
- Purpose: Local file storage (images, documents, uploads)
- Generated: Yes (created by `almacenamiento.preparar()` on startup)
- Committed: No (git-ignored; for production use S3-compatible storage)

**backend/prisma/migrations/:**
- Purpose: Database schema version history
- Generated: Yes (by `prisma migrate`)
- Committed: Yes (tracks schema changes across team)

**backend/prisma/datos/:**
- Purpose: Seed data (initial categories, demo sites)
- Generated: No (hand-written)
- Committed: Yes (shared seed for all environments)

**frontend/dist/:**
- Purpose: Production build output (HTML, CSS, JS bundles)
- Generated: Yes (by `npm run build`)
- Committed: No (git-ignored; rebuild on each deploy)

**frontend/public/assets/:**
- Purpose: Static images, icons, fonts (not bundled)
- Generated: No (hand-added)
- Committed: Yes (part of source)

**.planning/:**
- Purpose: GSD planning documents (architecture, conventions, testing, concerns)
- Generated: Yes (by `/gsd-map-codebase` and phase planners)
- Committed: Yes (tracked for continuity across sprints)

---

*Structure analysis: 2026-08-25*
