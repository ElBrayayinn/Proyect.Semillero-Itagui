---
phase: 01-estabilidad-de-c-mara-y-gps
plan: 02
subsystem: navigation
tags: [geolocation, gps, react-context, maplibre-gl, error-handling]

# Dependency graph
requires:
  - phase: 01-estabilidad-de-c-mara-y-gps (plan 01)
    provides: "Speed-conditioned camera bearing smoothing/easeTo duration in MapaNavegacionVivo.jsx"
provides:
  - "NavegacionContexto exposes senalPerdida (independent of error) for in-progress GPS signal loss, distinct from the pre-existing permission/startup error path"
  - "watchPosition failures during EN_MARCHA no longer overwrite estado/tramos/posicion — the map keeps showing the last known position"
  - "PanelNavegacion renders a distinct banner for senalPerdida, separate from the existing error banner"
  - "MapaNavegacionVivo freezes movement-bearing updates when posicion.precision > 30m (GPS indoor/degraded noise), while still tracking the last sample reference"
  - "Confirmed (no code change needed) that PERMISSION_DENIED on initial iniciar() is already visible via PanelNavegacion's error banner"
affects: [03-validacion-de-campo]

# Actuals (#2632)
actuals:
  tokens: 900
  tasks: 3
  commits: 2

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Two independent boolean/error fields in the same context (error vs senalPerdida) to let the UI distinguish blocking-at-start failures from non-blocking in-progress degradation, instead of overloading one field with two meanings"
    - "Precision-gated bearing updates: coords.accuracy used as a trust threshold before applying a new heading, decoupled from updating the position reference used for the next delta"

key-files:
  created: []
  modified:
    - frontend/src/planeacion/datos/NavegacionContexto.jsx
    - frontend/src/planeacion/ui/PanelNavegacion.jsx
    - frontend/src/planeacion/ui/MapaNavegacionVivo.jsx

key-decisions:
  - "Kept error (permission/startup) and senalPerdida (in-progress signal loss) as two separate state fields instead of unifying them behind one error type enum -- simpler diff, and the existing error consumers (iniciar/iniciarDesde paths) needed zero changes"
  - "watchPosition's error callback in vigilar now sets senalPerdida unconditionally regardless of fallo.code (1/2/3) -- once navigation is EN_MARCHA, any watchPosition failure means 'lost the live signal', and the distinction between PERMISSION_DENIED/POSITION_UNAVAILABLE/TIMEOUT mid-navigation doesn't change the correct UI response (keep last position, show one banner, wait for recovery)"
  - "PRECISION_DEGRADADA_M threshold set to 30m (matches the plan's exact spec) -- distinct from the existing 25m threshold used for the accuracy halo visualization (haloVisible), which serves a different purpose (visual honesty about GPS error) and was left untouched"
  - "ultimaMuestraRef.current updates on every reading with metros > 3, independent of precision -- only the bearing CALCULATION/APPLICATION is skipped under degraded precision, so the reference doesn't go stale and cause an artificial jump once signal quality recovers"

patterns-established:
  - "senalPerdida / error separation pattern: when a context has a single failure field serving two semantically different situations (blocking-at-start vs degrading-in-progress), split them rather than overload the meaning of one field with a discriminant"

requirements-completed: [GPS-01, GPS-02, GPS-03]

coverage:
  - id: D1
    description: "NavegacionContexto distinguishes initial permission/startup error from in-progress GPS signal loss via independent senalPerdida field"
    requirement: "GPS-03"
    verification:
      - kind: other
        ref: "cd frontend && npm run build"
        status: pass
      - kind: other
        ref: "grep for senalPerdida/setError call sites in NavegacionContexto.jsx confirming vigilar no longer calls setError and iniciar/iniciarDesde error paths are untouched"
        status: pass
    human_judgment: true
    rationale: "Build and static grep confirm the state machine wiring is correct, but only a real device test that actually loses GPS signal mid-navigation (airplane mode, or walking into a dead zone) can confirm the banner appears/disappears correctly and the map does not visually break -- deferred to the end-of-phase field verification per workflow.human_verify_mode=end-of-phase"
  - id: D2
    description: "PanelNavegacion renders a distinct banner for senalPerdida, visible only during EN_MARCHA, without hiding other panel content"
    requirement: "GPS-03"
    verification:
      - kind: other
        ref: "cd frontend && npm run build"
        status: pass
    human_judgment: true
    rationale: "Build proves no reference/syntax errors, but the actual visual layout (banner does not overlap/hide progress or instruction) needs a human looking at the rendered panel on a real device"
  - id: D3
    description: "MapaNavegacionVivo freezes movement-bearing updates when GPS precision is degraded (>30m), preventing erratic arrow rotation from indoor GPS noise"
    requirement: "GPS-02"
    verification:
      - kind: other
        ref: "cd frontend && npm run build"
        status: pass
      - kind: other
        ref: "code inspection: precisionConfiable guard added around bearing calc/setEnMovimiento in the movement-heading useEffect; ultimaMuestraRef update confirmed unconditional on metros>3"
        status: pass
    human_judgment: true
    rationale: "The threshold logic is verified by code inspection and build, but actual visual smoothness/lack of erratic rotation under real indoor GPS noise can only be judged by a human walking with a real device into a low-signal area -- deferred to end-of-phase field verification"
  - id: D4
    description: "PERMISSION_DENIED message (GPS-01) confirmed visible to the user via an existing, unmodified code path"
    requirement: "GPS-01"
    verification:
      - kind: other
        ref: "static trace: FichaSitio.jsx irAlSitio() -> navegacion.iniciar() -> on fallo.code===1 sets estado=ESTADOS.ERROR + error=MENSAJES_GEO[1] -> PanelNavegacion's `activa` (estado !== INACTIVA) stays true for ESTADOS.ERROR, no early return skips the error banner -> banner renders MENSAJES_GEO[1] text with an alert icon"
        status: pass
    human_judgment: true
    rationale: "Static trace through FichaSitio.jsx -> NavegacionContexto.jsx -> PanelNavegacion.jsx confirms the message reaches a visible DOM element, but confirming it actually appears correctly styled and readable on a real mobile browser's permission-denial flow requires a human, deferred to end-of-phase field verification"
  - id: D5
    description: "Frontend dev server verified startable and responsive; backend still cannot start due to unreachable MySQL in this dev environment (same blocker documented in 01-01)"
    verification:
      - kind: other
        ref: "cd frontend && npm run dev (localhost:5173 responded 200); cd backend && node src/server.js failed with Prisma P1001 (Can't reach database server at localhost:3308)"
        status: pass
    human_judgment: true
    rationale: "Frontend startup is proven again in this plan's environment; the three GPS field scenarios (permission denied, weak signal, signal loss in-progress) require a live backend serving calcularRuta plus a real device and are consolidated into the end-of-phase human checkpoint per workflow.human_verify_mode=end-of-phase -- this environment cannot run that test until MySQL connectivity is restored"

duration: 5min
completed: 2026-08-26
status: complete
---

# Phase 1 Plan 2: Estabilidad de Camara y GPS Summary

**Distincion explicita entre error de permiso/arranque y perdida de senal GPS en marcha (senalPerdida independiente de error en NavegacionContexto), banner dedicado en PanelNavegacion, y freno al calculo de rumbo de MapaNavegacionVivo cuando la precision del GPS supera 30 metros (ruido tipico de interiores).**

## Performance

- **Duration:** 5 min
- **Started:** 2026-08-26T01:31:41Z
- **Completed:** 2026-08-26T01:36:40Z
- **Tasks:** 3
- **Files modified:** 3

## Accomplishments
- `NavegacionContexto.jsx` ahora distingue dos situaciones que antes compartian el mismo campo `error`: (a) el permiso se deniega o falla ANTES de arrancar (bloqueante, `iniciar`/`iniciarDesde`, sin cambios de comportamiento) y (b) la senal se pierde DURANTE una navegacion ya en marcha (`vigilar`, nuevo campo `senalPerdida`) -- en el segundo caso el `estado`, `tramos` y `posicion` NUNCA se resetean, el mapa sigue mostrando la ultima posicion conocida
- `atender` limpia `senalPerdida` en cuanto llega una lectura valida, asi el aviso desaparece solo cuando la senal se recupera
- `PanelNavegacion.jsx` renderiza un banner distinto (mismo estilo de alerta que el de `error`, pero texto propio `MENSAJE_SENAL_PERDIDA`) visible unicamente mientras `estado === ESTADOS.EN_MARCHA`, sin ocultar el resto del panel
- `MapaNavegacionVivo.jsx` anade un guard de precision (`PRECISION_DEGRADADA_M = 30`): si `posicion.precision` supera ese umbral, el calculo y aplicacion del rumbo de marcha se salta (no gira la flecha por ruido), pero `ultimaMuestraRef.current` se sigue actualizando para no perder la referencia cuando la senal mejore
- Confirmado por rastreo estatico del codigo (FichaSitio.jsx -> NavegacionContexto.jsx -> PanelNavegacion.jsx) que el mensaje de permiso denegado (GPS-01) ya llega a un elemento visible -- no requirio cambios
- Entorno de verificacion preparado: frontend confirmado arrancando y respondiendo 200 en `localhost:5173`; backend sigue sin poder arrancar en este entorno por el mismo bloqueo de MySQL documentado en 01-01

## Task Commits

Each task was committed atomically:

1. **Task 1: Distinguir error de permiso inicial de perdida de senal en marcha** - `1bb4c55` (feat)
2. **Task 2: Congelar/suavizar rumbo con senal debil y verificar mensaje de permiso denegado** - `c5d8723` (fix)
3. **Task 3: Levantar entorno y dejar lista la verificacion de senal/permiso** - sin commit de codigo (tarea de verificacion de entorno; hallazgos documentados aqui, ver "Issues Encountered")

**Plan metadata:** (pendiente, ver commit siguiente a este SUMMARY)

_Note: Task 3 produced no file changes -- it is an environment verification/setup task, not a code task, consistent with the same pattern in 01-01's Task 3._

## Files Created/Modified
- `frontend/src/planeacion/datos/NavegacionContexto.jsx` - Agregado campo `senalPerdida` (useState, independiente de `error`), constante `MENSAJE_SENAL_PERDIDA` exportada, cambio del callback de error de `watchPosition` en `vigilar` (ya no llama `setError`, llama `setSenalPerdida(true)`), limpieza de `senalPerdida` en `atender` y en `terminar`, y exposicion de `senalPerdida` en el objeto `valor` del contexto
- `frontend/src/planeacion/ui/PanelNavegacion.jsx` - Desestructurado `senalPerdida` del contexto, importado `MENSAJE_SENAL_PERDIDA`, agregado banner de alerta condicionado a `senalPerdida && estado === ESTADOS.EN_MARCHA`
- `frontend/src/planeacion/ui/MapaNavegacionVivo.jsx` - Agregada constante `PRECISION_DEGRADADA_M = 30`, guard `precisionConfiable` en el useEffect de rumbo de marcha que salta el calculo/aplicacion del rumbo bajo precision degradada sin perder la actualizacion de `ultimaMuestraRef.current`

## Decisions Made
- `error` y `senalPerdida` se mantienen como campos separados (no un enum unificado) -- el diff es minimo y los consumidores existentes de `error` (flujo de arranque) no necesitaron ningun cambio
- El callback de error de `watchPosition` en `vigilar` pone `senalPerdida` en true sin distinguir `fallo.code` (1/2/3) -- una vez en marcha, cualquier fallo de `watchPosition` significa "se perdio la senal en vivo", y la respuesta correcta de UI es la misma en los tres casos (mantener ultima posicion, un solo banner, esperar recuperacion)
- El umbral `PRECISION_DEGRADADA_M` se fijo en 30 metros, tal como pedia el plan explicitamente -- se dejo intacto el umbral existente de 25 metros que usa `haloVisible` (visualizacion del halo de precision), que sirve un proposito distinto (transparencia visual sobre el error del GPS) y no debia tocarse
- `ultimaMuestraRef.current` se actualiza en cada lectura con `metros > 3` sin importar la precision -- solo se salta el CALCULO Y APLICACION del rumbo bajo precision degradada, para que la referencia no quede obsoleta y produzca un salto artificial cuando la senal mejore

## Deviations from Plan

None - plan executed exactly as written. Task 2's GPS-01 verification sub-task confirmed the existing code path already worked (as the plan anticipated: "de verificacion, no de reescritura"), so no fix was needed there.

## Issues Encountered

**Backend still cannot start in this development environment (same blocker as 01-01).** Attempting `node src/server.js` failed identically with a Prisma connection error:

```
Can't reach database server at `localhost:3308`
Please make sure your database server is running at `localhost:3308`.
```

MySQL remains unreachable at the configured port in this sandboxed environment. This is the same environment/infrastructure gap already documented in 01-01-SUMMARY.md and STATE.md -- not a regression introduced by this plan, and none of the files this plan touched interact with the database connection. Frontend verification was performed independently (200 OK on `localhost:5173`), confirming the navigation UI code builds and serves. The three GPS field scenarios (permission denied, weak signal/indoor, signal loss in-progress) described in Task 3's human-check require a live backend computing real routes plus a real device, and remain deferred to the end-of-phase human checkpoint per `workflow.human_verify_mode: end-of-phase`.

**Impact:** No new risk beyond what 01-01 already flagged. Reaffirming: whoever runs the end-of-phase field verification must first confirm MySQL connectivity on the actual demo machine.

## User Setup Required

None - no external service configuration required by this plan's code changes. See "Issues Encountered" above for the pre-existing MySQL connectivity requirement needed for the end-of-phase field verification and the demo itself.

## Next Phase Readiness

- GPS error/signal-loss state machine and precision-based bearing freeze are implemented and build cleanly; ready for the end-of-phase field verification checkpoint alongside the rest of Phase 01 (both 01-01 and 01-02 deliverables)
- All three GPS requirements (GPS-01, GPS-02, GPS-03) have code-level implementation/verification in place; remaining risk is entirely in the un-run real-device field test, consolidated per `workflow.human_verify_mode: end-of-phase`
- **Blocker for full field verification (unchanged from 01-01):** MySQL must be reachable for the backend to serve routes before the human field test can be meaningfully executed on a real device
- Phase 02 (aviso de ruta aproximada) and Phase 03 (validacion de campo) are unaffected by this plan's changes but Phase 03's validation will inherit the same MySQL-availability requirement, plus the need to specifically exercise: denying permission, walking indoors/low-signal, and toggling airplane mode mid-navigation

## Self-Check: PASSED

- FOUND: frontend/src/planeacion/datos/NavegacionContexto.jsx
- FOUND: frontend/src/planeacion/ui/PanelNavegacion.jsx
- FOUND: frontend/src/planeacion/ui/MapaNavegacionVivo.jsx
- FOUND commit: 1bb4c55 (Task 1)
- FOUND commit: c5d8723 (Task 2)

---
*Phase: 01-estabilidad-de-c-mara-y-gps*
*Completed: 2026-08-26*
