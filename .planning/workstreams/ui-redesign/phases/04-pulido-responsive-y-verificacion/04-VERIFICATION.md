---
phase: 04-pulido-responsive-y-verificacion
status: human_needed
verified_at: 2026-08-25
verification_scope: frontend, backend, database, protected-map-diff
---

# Verificación final — rediseño UI/UX

## Resultado

La implementación de las fases 1–4 está aplicada en `feature/ui-ux-gsd` y los
servicios locales están levantados. La verificación automatizada pasa salvo el
script `npm run humo`, que intenta importar Leaflet en Node sin `window`; ese
fallo es del arnés de humo existente, no de las vistas modificadas.

## Comprobaciones ejecutadas

| Comprobación | Resultado |
| --- | --- |
| `frontend/npm run assets` | PASS — 16/16 assets presentes |
| `frontend/npm run build` | PASS — Vite compiló 274 módulos |
| `frontend/npm run humo` | BLOCKED — Leaflet SSR: `ReferenceError: window is not defined` |
| `backend/npm test` | PASS — 187 tests, 0 fallos |
| `backend/npm run db:preparar` | PASS — migración inicial y seed completos |
| `GET /api/salud` | PASS — `estado: ok` |
| `GET /api/configuracion/publica` | PASS — datos públicos sembrados |
| `GET http://localhost:5173/` | PASS — HTTP 200 |
| `git diff --check` | PASS |
| diff de rutas protegidas del mapa | PASS — vacío |

## Servicios levantados

- MySQL 8.4: proceso local con datadir aislado en
  `C:\Users\USUARIO\AppData\Local\Temp\semillero-mysql-data`, puerto 3306.
- Backend: `http://localhost:4000`.
- Frontend: `http://localhost:5173`.

## Rutas protegidas revisadas

No aparecen cambios en:

- `frontend/src/compartido/ui/Mapa.jsx`
- `frontend/src/planeacion/ui/MapaNavegacionVivo.jsx`
- `frontend/src/planeacion/datos/NavegacionContexto.jsx`
- `frontend/src/planeacion/datos/navegacion-viva.js`
- `frontend/src/sitios/ui/MapaSitios.jsx`
- `backend/src/modules/rutas/*`

## Limitación restante

Falta la confirmación visual humana a 320/375/768/1280 px en las rutas
principales. La aplicación está disponible para esa revisión manual con los
servicios anteriores encendidos.
