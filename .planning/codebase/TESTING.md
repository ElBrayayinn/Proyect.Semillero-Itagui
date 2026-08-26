# Testing Patterns

**Analysis Date:** 2026-08-25

## Test Framework

**Runner:**
- Backend: Node.js built-in `node:test` (no external framework)
- Node version: ES modules (type: "module" in package.json)
- Run all tests: `npm test` = `node --test "test/**/*.test.js"`

**Assertion Library:**
- Backend: Node.js built-in `node:assert/strict` 
- No external assertion library (assert/strict provides all assertions)

**Run Commands:**
```bash
npm test              # Run all tests: node --test "test/**/*.test.js"
npm run humo          # Frontend smoke test: compile all routes server-side, catch render errors
npm run assets        # Frontend asset verification: check presence of design photos in public/assets/
```

**Frontend Testing:**
- No unit/integration test framework detected (Jest, Vitest, etc.)
- Only smoke testing via `humo.mjs` (server-side render check)
- Only asset verification via `verificar-assets.mjs`
- No end-to-end test runner configured

## Test File Organization

**Location:**
- Backend: `backend/test/[name].test.js` — co-located in dedicated `test/` directory at project root
- Frontend: No test files detected; only scripts in `frontend/scripts/`

**Naming:**
- Test files: `[feature].test.js` (e.g., `contenido.test.js`, `rutas.test.js`, `busqueda.test.js`)
- Test suites: One per file, no nested suites observed

**Structure:**
```
backend/test/
├── busqueda.test.js          # Search feature validation
├── calidad.test.js           # Quality/completeness checks
├── contenido.test.js         # Editorial content + newsletter validation
├── dias-habiles.test.js      # Business day calculations
├── distancias.test.js        # Geographic distance calculations
├── horarios.test.js          # Schedule logic
├── ics.test.js               # iCalendar generation
├── informes.test.js          # Report generation
├── panel.test.js             # Admin panel operations
├── permisos.test.js          # Role-based access control
├── planificador.test.js      # Visit planning logic
├── plazos.test.js            # Legal deadline calculations (PQRS)
├── rutas.test.js             # Route optimization & ordering
├── seo.sitemap.test.js       # Sitemap generation
└── seo.test.js               # SEO & metadata
```

## Test Structure

**Suite Organization:**
```javascript
import test from 'node:test'
import assert from 'node:assert/strict'

import { esquemaGuardar, esquemaBloque } from '../src/modules/...'
import { puede, CAPACIDADES } from '../src/shared/lib/permisos.js'

// Describe-like: section comments with dashes
// ── Editor de contenido editorial ────────────────────────────────────────

test('solo se pueden editar las páginas declaradas', () => {
  for (const pagina of PAGINAS) {
    assert.doesNotThrow(() => esquemaPagina.parse({ pagina }))
  }
  assert.throws(() => esquemaPagina.parse({ pagina: 'inventada' }))
})

test('el nombre del bloque va en kebab y sin mayúsculas', () => {
  assert.doesNotThrow(() => esquemaBloque.parse({ ...  }))
  assert.throws(() => esquemaBloque.parse({ ... }))
})
```

**Patterns:**
- No setup/teardown (beforeEach/afterEach) — tests are pure
- Section comments use dashes: `// ── Section name ────────────────────`
- Imports at top: modules under test, then validators/schemas, then utilities
- One test per semantic behavior, not per function
- Assertions use: `assert.equal()`, `assert.doesNotThrow()`, `assert.throws()`, `assert.deepEqual()`, `assert.ok()`, `assert.match()`

## Mocking

**Framework:** 
- No mocking library detected (no Sinon, Jest mock, etc.)
- Pure functions and validators tested directly

**Patterns:**
- Input/output testing only
- No database mocking (validators test against schema, not DB)
- No external service mocking detected

**What to Mock:**
- Database calls (when testing services): use test fixtures in memory
- External APIs (when needed): not currently mocked, tests assume availability

**What NOT to Mock:**
- Validators (Zod schemas) — test validation logic directly
- Permission checks — test `puede()` function with real role/capability data
- Pure utility functions (distance calc, date logic) — no mocks needed

## Fixtures and Factories

**Test Data:**
- No factories detected
- Test data embedded inline within test cases
- Coordinate fixtures example from `rutas.test.js`:
  ```javascript
  const EN_FILA = [
    { lat: 6.170, lng: -75.600 }, // partida
    { lat: 6.173, lng: -75.600 },
    { lat: 6.171, lng: -75.600 },
    { lat: 6.172, lng: -75.600 },
  ]
  ```

**Location:**
- Fixtures at top of test file, below imports
- Constants accessible to all tests in same file
- No shared fixtures directory detected

## Coverage

**Requirements:** 
- No coverage tool configured or enforced
- No `.nyc` or Istanbul config detected
- Coverage target: not specified

**View Coverage:**
- Not available; no coverage tooling configured
- Manual inspection of test files shows coverage of:
  - Validators: comprehensive (all edge cases)
  - Business logic: selective (core algorithms, permission checks)
  - Database/repository layer: none (no unit tests)
  - Controllers: none (integration testing via full API calls)

## Test Types

**Unit Tests:**
- **Scope:** Validators (Zod schemas), permissions, pure utility functions
- **Approach:** Direct function calls with test inputs, assert on output
- **Example:** `test('el correo del boletín se normaliza a minúsculas', () => { ... })`
- **Count:** 15 test files, ~80+ individual test cases

**Integration Tests:**
- **Scope:** None detected
- **Approach:** Not implemented
- **Note:** API would need live server + database to test; currently only validators tested

**E2E Tests:**
- **Framework:** Not used; no Cypress, Playwright, Selenium configured
- **Frontend:** Only smoke testing via `humo.mjs` (server-side render verification)
  - Compiles all routes to JavaScript, runs them on Node, catches thrown errors
  - No browser automation or interaction testing
  - Run: `npm run humo`

**Smoke Test (Frontend):**
- **Purpose:** Verify all React components can render without throwing
- **Approach:** 
  - Build all routes as Node.js modules (ESR mode)
  - Execute each route's render function
  - Catch and report errors
  - Files: `frontend/scripts/humo.mjs`, `frontend/scripts/humo.jsx`
  - Run: `npm run humo`

## Common Patterns

**Validator Testing:**
```typescript
// ── Boletín ────────────────────────────────────────────────────────────────

test('el correo del boletín se normaliza a minúsculas', () => {
  const { correo } = esquemaSuscribir.parse({ correo: '  Vecina@Itagui.GOV.co ' })
  assert.equal(correo, 'vecina@itagui.gov.co')
})

test('un correo mal escrito se rechaza con un mensaje legible', () => {
  try {
    esquemaSuscribir.parse({ correo: 'no-es-un-correo' })
    assert.fail('debió rechazarlo')
  } catch (error) {
    assert.match(error.issues[0].message, /correo/i)
  }
})
```

**Permission Testing:**
```javascript
test('editar contenido es capacidad del Editor, no de Consulta', () => {
  assert.ok(CAPACIDADES['contenido.escribir'], 'la capacidad debe estar declarada')
  assert.equal(puede('ADMIN', 'contenido.escribir'), true)
  assert.equal(puede('EDITOR', 'contenido.escribir'), true)
  assert.equal(puede('CONSULTA', 'contenido.escribir'), false)
})
```

**Algorithm Testing:**
```javascript
// Route optimization
test('el punto de partida nunca se mueve de la primera posición', () => {
  const { orden } = ordenarPorCercania(EN_FILA)
  assert.equal(orden[0], 0)
})

test('el orden propuesto nunca es peor que el orden de entrada', () => {
  const matriz = matrizDeDistancias(EN_FILA)
  const original = EN_FILA.map((_, i) => i)
  const { orden, metros } = ordenarPorCercania(EN_FILA)

  assert.ok(metros <= largoDelOrden(original, matriz))
  assert.equal(metros, largoDelOrden(orden, matriz))
})
```

**Async Testing:**
- No async test patterns observed (no database operations tested)
- All tested functions are synchronous validators or pure utilities
- Promise-based tests would use standard Node test runner async support

**Error Testing:**
```javascript
test('reordenar exige al menos un bloque con su posición', () => {
  assert.doesNotThrow(() =>
    esquemaReordenar.parse({ bloques: [{ bloque: 'hitos', orden: 0 }] }),
  )
  assert.throws(() => esquemaReordenar.parse({ bloques: [] }))
})
```

## Test Results & Output

**Backend (`npm test`):**
- Passes/fails reported via exit code
- Test output: test name, pass/fail status
- No detailed coverage report

**Frontend (`npm run humo`):**
```
Rutas: 24 · correctas: 21 · fallos: 3
  ✗ /admin/sitios/123/editar — TypeError: ...
```

**Frontend (`npm run assets`):**
```
Fotografías del diseño en public/assets/

  ✓ agua.png                  456 KB
  ✓ atardecer.png             512 KB
  · noche.png                 falta

16 de 18 presentes.
```

---

*Testing analysis: 2026-08-25*
