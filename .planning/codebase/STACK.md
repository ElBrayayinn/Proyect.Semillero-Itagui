# Technology Stack

**Analysis Date:** 2026-08-25

## Languages

**Primary:**
- JavaScript (ES2020+) - Backend (Node.js) and frontend (React)
- TypeScript - Not used; pure JavaScript with JSDoc comments

**Secondary:**
- CSS - Styling (portal uses custom CSS with design tokens)
- SQL - MySQL queries via Prisma ORM

## Runtime

**Environment:**
- Node.js (LTS recommended based on `.env.example`)
- Browser (modern: Chrome, Firefox, Safari, Edge)

**Package Manager:**
- npm
- Lockfile: `package-lock.json` present in both `backend/` and `frontend/`

## Frameworks

**Core:**
- Express 4.21.1 - REST API server (`backend/src/app.js`)
- React 18.3.1 - Frontend UI library (`frontend/src/app/`)
- React Router 6.26.2 - Client-side routing

**Maps & Visualization:**
- Leaflet 1.9.4 - Static map rendering with tile layers (`frontend/src/compartido/ui/Mapa.jsx`)
- MapLibre GL 5.24.0 - 3D vector map for live navigation (`frontend/src/planeacion/ui/MapaNavegacionVivo.jsx`)
- React Leaflet 4.2.1 - React bindings for Leaflet
- React Map GL 8.1.2 - React bindings for MapLibre GL

**Build/Dev:**
- Vite 5.4.8 - Frontend bundler and dev server (`frontend/vite.config.js`)
- @vitejs/plugin-react 4.3.1 - React support for Vite

## Key Dependencies

**Critical:**
- @prisma/client 5.22.0 - ORM for MySQL database operations (`backend/src/shared/lib/prisma.js`)
- bcryptjs 2.4.3 - Password hashing for admin accounts
- jsonwebtoken 9.0.2 - JWT token generation and validation for sessions
- express-rate-limit 7.4.1 - Request throttling (30 routes/hour limit per session)

**Infrastructure & Security:**
- helmet 8.0.0 - Security headers (CORS policy, CSP disabled for frontend rendering)
- cors 2.8.5 - Cross-Origin Resource Sharing configuration (`backend/src/app.js:39`)
- compression 1.7.5 - gzip compression for API responses
- dotenv 16.4.5 - Environment variable management
- cookie-parser 1.4.7 - HTTP-only cookie parsing for refresh tokens
- zod 3.23.8 - Environment validation schema (`backend/src/config/index.js:13`)

**Data & File Handling:**
- multer 2.2.0 - File upload middleware
- sharp 0.33.5 - Image processing and optimization
- exceljs 4.4.0 - Excel export for analytics/reports
- pdfkit 0.15.1 - PDF generation for documents

**Utilities:**
- date-fns 4.1.0 - Date manipulation
- date-fns-tz 3.2.0 - Timezone handling (hardcoded to America/Bogota in config)
- nodemailer 6.9.16 - Transactional email sending

## Configuration

**Environment:**
- Configuration loaded and validated at startup from `.env` using Zod schema (`backend/src/config/index.js`)
- Separate secrets for JWT access token and refresh token (must differ in production)
- API key separation: ArcGIS routes key (server-only), ArcGIS mapbase key (domain-restricted, sent to browser)

**Key Configs Required:**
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

**Build:**
- Frontend: Vite config at `frontend/vite.config.js`
- Backend: Node.js native ESM (no build step required)
- Entry points:
  - Backend: `backend/src/server.js`
  - Frontend: `frontend/src/main.jsx`

## Platform Requirements

**Development:**
- Node.js (latest LTS or current)
- npm 9+
- MySQL 5.7+ or 8.0+
- Port 4000 available (backend)
- Port 5173 available (frontend, with `strictPort: true` in Vite config)

**Production:**
- Deployment target: Linux server (or Windows with Node.js)
- MySQL database (production instance)
- S3 or local filesystem for file storage
- SMTP server for transactional email (or console fallback)
- HTTPS URLs required (`URL_PORTAL` and `URL_API` must use https:// in production)
- HTTP-only secure cookies enforced in production

---

*Stack analysis: 2026-08-25*
