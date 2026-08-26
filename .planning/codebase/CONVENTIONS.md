# Coding Conventions

**Analysis Date:** 2026-08-25

## Naming Patterns

**Files:**
- Backend modules: `[nombre].[tipo].js` (e.g., `auth.controller.js`, `auth.service.js`, `auth.repository.js`)
  - Types: controller, service, repository, routes, validators, tareas (scheduled tasks)
- Frontend components: PascalCase `.jsx` (e.g., `Acceso.jsx`, `Icon.jsx`)
- Frontend data/hooks: camelCase `.jsx` or `.js` (e.g., `SesionContexto.jsx`, `useConsulta.js`, `api.js`)
- Test files: `[nombre].test.js` (e.g., `contenido.test.js`, `rutas.test.js`)
- Shared utilities: kebab-case `.js` (e.g., `verificar-assets.mjs`)

**Functions:**
- Backend: camelCase for utility functions, verbos (iniciarSesion, guardarUsuario, validarDatos)
- React components: PascalCase
- Hooks: camelCase, prefixed with `use` (e.g., `useConsulta`, `useSesion`, `usePortal`)
- Exported constants: SCREAMING_SNAKE_CASE (e.g., `LIMITE_FUERZA_BRUTA`, `MINIMO_VISIBLE_MS`)
- Internal constants: camelCase or SCREAMING_SNAKE_CASE by scope (e.g., `RONDAS = 12`, `NIVELES = {...}`)

**Variables:**
- Entire codebase uses **Spanish naming** for domain concepts:
  - Backend: `usuario`, `correo`, `contrasena`, `sitio`, `evento`, `recorrido`, `ruta`, `plazos`, `pqrs`, `sesion`, `permiso`
  - Frontend: `configuracion`, `sesion`, `portal`, `recorrido`, `navegacion`, `sitios`, `eventos`
  - API responses: Spanish field names throughout
- Prefer descriptive names: `hashContrasena` not `pwd`, `nombreCompleto` not `name`
- Function parameters: Spanish (e.g., `async function iniciarSesion({ correo, contrasena, ip })`)

**Types & Validation:**
- Zod schemas exported as `esquema[Nombre]` (e.g., `esquemaGuardar`, `esquemaSuscribir`, `esquemaToken`)
- Error codes: SCREAMING_SNAKE_CASE, Spanish (e.g., `CREDENCIALES_INVALIDAS`, `NO_AUTENTICADO`, `SIN_PERMISO`)

## Code Style

**Formatting:**
- No ESLint/Prettier config detected — style determined by observed patterns
- **Spacing:** 2 spaces for indentation
- **Line length:** No strict limit observed; comments wrap at ~80 chars
- **Semicolons:** Used consistently in backend and test files; some frontend components omit them
- **Arrow functions:** Preferred for inline callbacks and utils
- **Comments:** Block comments (`/** ... */`) for file headers; inline (`//`) for logic clarification
- **Imports:** One per line, grouped (external libs, config, modules, lib, specific)

**Linting:**
- No `.eslintrc` or linting config detected
- Backend relies on code review and conventions
- Frontend (React) relies on React conventions only
- Comment hint in `errores.js` line 64: `/* eslint-disable-next-line no-unused-vars */` suggests history of ESLint but not currently active

## Import Organization

**Backend Order:**
1. Node.js built-ins (e.g., `import bcrypt from 'bcryptjs'`)
2. External libraries (express, zod, etc.)
3. Application config (e.g., `import config from '../../config/index.js'`)
4. Errors module (e.g., `import { ErrorApp, ErrorNoAutenticado } from '../../shared/errors/index.js'`)
5. Shared libraries (e.g., `import logger from '../../shared/lib/logger.js'`)
6. Local module files (e.g., `import * as repositorio from './auth.repository.js'`)

**Frontend Order:**
1. React (e.g., `import React from 'react'`, `import { useState } from 'react'`)
2. React Router (e.g., `import { Navigate, useLocation } from 'react-router-dom'`)
3. Components (relative or aliased) (e.g., `import ImageSlot from '@/compartido/ui/ImageSlot.jsx'`)
4. Hooks/data (e.g., `import useConsulta from './useConsulta.js'`, `import api from './api.js'`)
5. CSS (e.g., `import '../estilos/panel.css'`)

**Path Aliases:**
- Frontend uses `@/` for src-root imports (e.g., `@/compartido/ui/ImageSlot.jsx`)
- Configured in `jsconfig.json`

## Error Handling

**Patterns:**
- **Backend:** All domain errors extend `ErrorApp` from `backend/src/shared/errors/index.js`
  - Each error type has predefined HTTP status and business code (e.g., `ErrorNoAutenticado` → 401, `NO_AUTENTICADO`)
  - Error messages always in Spanish and user-friendly
  - Unexpected errors (5xx) show generic message to user; details go to log
  - Example usage: `throw new ErrorReglaDeNegocio('No se puede cerrar: la PQRS ya fue resuelta')`
- **Frontend:** 
  - Async operations wrapped in try/catch with `setError(fallo)` state
  - Error passed to child components or displayed in UI via `{error && <ErrorMessage error={error} />}`
  - API responses with `error: { codigo, mensaje, detalles }` shape

**Validation:**
- Backend uses Zod validators in `[module].validators.js`
- Schemas prefixed `esquema*`
- Validation happens at middleware layer before controller
- Frontend validates forms via controlled inputs and manual checks

**Common Patterns:**
```javascript
// Backend - throwing domain error
if (!usuario.activo) {
  throw new ErrorNoAutenticado('Tu cuenta está desactivada...')
}

// Frontend - async error handling
try {
  await iniciarSesion({ correo, contrasena })
} catch (fallo) {
  setError(fallo)
} finally {
  setEnviando(false)
}
```

## Logging

**Framework:** Custom logger in `backend/src/shared/lib/logger.js`

**Log Levels:**
- `logger.depuracion(mensaje, datos)` — verbose debug info
- `logger.info(mensaje, datos)` — normal operation
- `logger.aviso(mensaje, datos)` — warnings
- `logger.error(mensaje, datos)` — error events

**Patterns:**
- Development: human-readable format with color, timestamp, and JSON data
- Production: single JSON line per event (for centralized log collection)
- Errors logged with stack trace in non-production; generic message in production
- Audit trail: User ID and IP logged for sensitive operations
- Example: `logger.error('No se pudo arrancar el servidor', { detalle: error.message, pila: error.stack })`

**Frontend:**
- Uses `console` (no custom logger)
- Development: console.log, console.warn for debugging
- No production logging configuration observed

## Comments

**When to Comment:**
- Every exported function/constant has JSDoc block
- Every module has file-level header explaining purpose
- Inline comments clarify "why" not "what" (code should be obvious)
- Comments in Spanish throughout (matching domain language)
- Complex algorithms (route optimization, cache logic) have step-by-step explanation

**JSDoc/TSDoc:**
- Used consistently in backend modules
- Example from `auth.service.js`:
  ```javascript
  /**
   * Inicia sesion.
   * @param {{correo:string, contrasena:string, ip?:string}} datos
   */
  export async function iniciarSesion({ correo, contrasena, ip = null }) { ... }
  ```
- Frontend uses simpler JSDoc for hooks:
  ```javascript
  /**
   * @param {(senal: AbortSignal) => Promise<any>} consultar
   * @param {Array} dependencias — cuando cambian, se vuelve a consultar
   */
  export function useConsulta(consultar, dependencias = [], opciones = {}) { ... }
  ```

## Function Design

**Size:**
- Controllers: 1-15 lines (translate HTTP to service)
- Services: 10-50 lines (business logic, may call repository)
- Repositories: 5-20 lines (direct DB queries via Prisma)
- No functions appear to exceed 100 lines significantly

**Parameters:**
- Prefer destructuring objects over positional args: `{ correo, contrasena, ip = null }`
- Provide defaults for optional params
- Backend routes receive `(req, res, next)` standard; extract validated data via `req.validado`

**Return Values:**
- Services return meaningful objects: `{ usuario, acceso, refresco }`
- Repositories return Prisma query results directly
- Controllers never return—they call `res.json()` or `next(error)`
- React components return JSX; hooks return state + setters or derived data

## Module Design

**Exports:**
- Each module exports specific functions/components, not namespace
- Example: `export async function login(req, res) { ... }`
- Barrel files (`index.js`) aggregate only when needed (e.g., `backend/src/modules/index.js` mounts all routes)

**Barrel Files:**
- Used in backend to centralize route mounting (`backend/src/modules/index.js`)
- Used in frontend sparingly—most imports reference specific files
- Not used for re-exporting errors (import directly from `backend/src/shared/errors/index.js`)

**Organization:**
- Backend modules follow strict layer pattern: `[name].controller.js`, `[name].service.js`, `[name].repository.js`, `[name].validators.js`, `[name].routes.js`
- Frontend modules group by feature: `administracion/`, `sitios/`, `planeacion/`
  - Subdirs: `ui/` (components), `datos/` (hooks, context, API calls), `estilos/` (CSS)
- Shared code in `backend/src/shared/` (lib + middleware + errors)

**Middleware Convention:**
- Request validators wrap `req.validado.cuerpo`, `req.validado.parametros`, `req.validado.consulta`
- Authentication middleware attaches `req.usuario` with decoded JWT
- Audit middleware auto-logs admin endpoints

---

*Convention analysis: 2026-08-25*
