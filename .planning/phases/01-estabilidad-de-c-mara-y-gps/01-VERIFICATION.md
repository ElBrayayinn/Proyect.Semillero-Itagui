---
phase: 01-estabilidad-de-c-mara-y-gps
verified: 2026-08-25T21:00:00-05:00
status: human_needed
score: 6/6 must-haves present and wired (0 code-level gaps); 4 of 6 behavior-dependent truths routed to human verification
behavior_unverified: 4
overrides_applied: 0
human_verification:
  - test: "A pie: caminar al menos 100 metros incluyendo un giro de esquina (cambio de direccion mayor a 45 grados)."
    expected: "La flecha/camara gira suavemente, sin saltos, y no se congela salvo cuando el usuario esta realmente detenido."
    why_human: "Requiere un dispositivo real con GPS/brujula reales; el build y la auditoria estatica solo prueban que el codigo de smoothing esta presente y cableado (velocidadRef, factorSuavizado, easeTo duration), no que se sienta estable en movimiento real (NAV-01)."
  - test: "En vehiculo (o simulando velocidad con throttle de posicion): recorrer una via a mayor velocidad."
    expected: "La camara no oscila erraticamente entre lecturas de GPS ni queda visiblemente atras de la posicion real (lag mayor a 1-2 segundos)."
    why_human: "El umbral VELOCIDAD_VEHICULO_KMH=15 y las constantes de easeTo (300ms/600ms) estan presentes y wired, pero solo un recorrido real en vehiculo confirma que la eleccion de constantes se siente correcta con GPS ruidoso real (NAV-02)."
  - test: "Seguimiento manual: arrastrar el mapa durante la navegacion, confirmar que aparece el boton de recentrar, y que al tocarlo la camara vuelve al modo seguimiento sin saltos extranos."
    expected: "El seguimiento se detiene al arrastrar y se reanuda sin pelear el gesto del usuario al tocar recentrar."
    why_human: "La auditoria estatica confirma que `setSiguiendo` solo se llama en onDragStart (false) y en el boton de recentrar (true) -- sin rutas alternas que lo reseteen -- pero la sensacion de que 'no le pelea el gesto' al usuario es un juicio de UX que solo un humano puede dar (NAV-03)."
  - test: "Permiso denegado (GPS-01): denegar explicitamente el permiso de ubicacion al abrir el modal de navegacion."
    expected: "Aparece un mensaje en espanol explicando la situacion (no un error crudo del navegador) y una accion visible para continuar (elegir punto en el mapa)."
    why_human: "El rastreo estatico (FichaSitio.jsx -> iniciar() -> MENSAJES_GEO[1] -> PanelNavegacion banner) confirma que el mensaje llega a un elemento visible del DOM, pero el render final, estilos y legibilidad en un navegador movil real requieren inspeccion humana."
  - test: "Senal debil/indoor (GPS-02): con la navegacion en marcha, entrar a un espacio cerrado o simular precision degradada (posicion.precision > 30m)."
    expected: "La flecha de navegacion NO gira erraticamente mientras la precision es mala -- se mantiene en su ultima orientacion conocida, y la camara tampoco 'tiembla' paneando hacia cada lectura ruidosa (fix WR-01 aplicado)."
    why_human: "El guard de precision (PRECISION_DEGRADADA_M=30) esta presente y aplicado tanto al calculo de rumbo como al easeTo de camara (post-fix WR-01), pero solo un recorrido real bajo techo con GPS degradado de verdad puede confirmar que no hay ruido residual visible."
  - test: "Perdida de senal en marcha (GPS-03): con la navegacion en marcha, activar modo avion o alejarse de cualquier senal de GPS por al menos 20 segundos, luego restaurar la senal."
    expected: "Aparece un banner claro y distinto del de permiso denegado, el mapa no queda en blanco ni se resetea el progreso, sigue mostrando la ultima posicion conocida; al restaurar la senal el banner desaparece y la navegacion continua con normalidad."
    why_human: "El campo `senalPerdida` esta wired end-to-end (vigilar -> setSenalPerdida(true), atender -> setSenalPerdida(false), banner condicionado a EN_MARCHA, y el bug de CR-01 -- flag colgado entre viajes reutilizados -- ya esta corregido), pero solo una perdida de senal real en dispositivo confirma el comportamiento visual completo."
---

# Phase 1: Estabilidad de Camara y GPS Verification Report

**Phase Goal:** Estabilidad de Cámara y GPS — asegurar que la cámara de navegación en vivo mantiene bearing/pitch estables a pie y en vehículo, y que los fallos de GPS (permiso denegado, señal débil, señal perdida en curso) se comunican con claridad al usuario en vez de fallar en silencio.

**Verified:** 2026-08-25T21:00:00-05:00
**Status:** human_needed
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | A pie, la cámara sigue al visitante con bearing/pitch estables, sin saltos al cruzar 0/360° (NAV-01) | ⚠️ PRESENT_BEHAVIOR_UNVERIFIED | `MapaNavegacionVivo.jsx` computes `velocidadRef`/`rumboMovRef` per accepted sample, `suavizarRumbo` averages by cos/sin vector components (lines 134-141) — mathematically wraparound-safe, confirmed by inspection and documented in-code comment. Build passes. No behavioral test exercises real device motion. |
| 2 | En vehículo, la cámara mantiene el rumbo sin giros bruscos ni oscilaciones (NAV-02) | ⚠️ PRESENT_BEHAVIOR_UNVERIFIED | `VELOCIDAD_VEHICULO_KMH = 15` (line 46) drives factor 0.5/duration 300ms vs 0.35/600ms walking (lines 293, 383-387). Review-caught bug CR-02 (stale timestamp corrupting velocity estimate after degraded reading) confirmed fixed at lines 305-308 (`ultimaMuestraTiempoRef.current = Date.now()` now paired with position update). No behavioral test of real vehicle GPS noise. |
| 3 | El usuario puede arrastrar el mapa para desactivar el seguimiento y volver a centrarlo con un toque explícito (NAV-03) | ✓ VERIFIED (wiring); UX feel routed to human | `setSiguiendo` occurrences confirmed exhaustive: `useState(true)` (239), `onDragStart={() => setSiguiendo(false)}` (478), recentrar button `onClick={() => setSiguiendo(true)}` (566). Grep found no other call site — no automatic reset path exists (matches review-audited claim). Core wiring invariant verified; only the "doesn't fight the gesture" UX quality is deferred to human. |
| 4 | Si el usuario deniega el permiso de ubicación, ve un mensaje claro explicando qué hacer, no un error crudo (GPS-01) | ✓ VERIFIED (wiring); visual render routed to human | Static trace confirmed: `iniciar()`'s `getCurrentPosition` error callback (line 338-342) sets `error = MENSAJES_GEO[fallo.code]` (`"No diste permiso de ubicación. Puedes elegir un punto de partida en el mapa."` for code 1) and `estado = ESTADOS.ERROR`. `PanelNavegacion.jsx` renders this in a visible alert banner (lines 155-160), gated only on `activa` (estado !== INACTIVA) being true, which holds for ESTADOS.ERROR. No dead-end in the render tree. |
| 5 | Con señal GPS débil/indoor o usuario detenido, el rumbo se congela/suaviza en vez de rotar sin sentido (GPS-02) | ⚠️ PRESENT_BEHAVIOR_UNVERIFIED | `PRECISION_DEGRADADA_M = 30` guard (line 52) skips bearing calc/application when `posicion.precision > 30` (line 288-289), while still updating `ultimaMuestraRef`/`ultimaMuestraTiempoRef` (lines 305-308) so the reference doesn't go stale. Review-caught WR-01 (camera still panned to noisy readings even with bearing frozen) confirmed fixed: camera effect now checks `degradada` and uses a 1500ms soft duration (lines 379-394). No behavioral test with real degraded GPS. |
| 6 | Si se pierde la señal GPS durante la navegación, el usuario ve un aviso claro y distinto del de permiso denegado, sin que el mapa quede inconsistente (GPS-03) | ⚠️ PRESENT_BEHAVIOR_UNVERIFIED | `senalPerdida` is an independent `useState(false)` field (line 80) from `error`. `vigilar`'s `watchPosition` error callback calls `setSenalPerdida(true)` without touching `estado`/`tramos`/`posicion` (lines 262-279). `atender` clears it on a valid reading (line 184, first line of the callback). `PanelNavegacion.jsx` renders a distinct banner gated on `senalPerdida && estado === ESTADOS.EN_MARCHA` (lines 166-171), separate from the `error` banner. Review-caught CR-01 (flag not reset on reused-context new trip, causing false "signal lost" on a fresh healthy trip) confirmed fixed: `iniciarDesde` now calls `setSenalPerdida(false)` and `setOfreceRecalcular(false)` at the top (lines 289-290). No behavioral test of a real signal-loss/recovery cycle. |

**Score:** 6/6 must-haves present, substantive, and wired at the code level. 4 of 6 truths are behavior-dependent (state transitions / UX feel under real GPS conditions) and have no automated test exercising them — routed to human verification per `workflow.human_verify_mode: end-of-phase`. This matches the executor's own stated intent (both SUMMARY.md files explicitly deferred field tests to end-of-phase and could not run them due to the MySQL environment gap).

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `frontend/src/planeacion/ui/MapaNavegacionVivo.jsx` | Speed-conditioned camera smoothing/duration; precision-gated bearing and camera panning | ✓ VERIFIED | All constants (`VELOCIDAD_VEHICULO_KMH`, `PRECISION_DEGRADADA_M`), refs (`velocidadRef`, `ultimaMuestraTiempoRef`), and effects present, substantive, and wired into the render (bearing calc, camera easeTo). |
| `frontend/src/planeacion/datos/NavegacionContexto.jsx` | Explicit distinction between initial permission error and in-progress signal loss | ✓ VERIFIED | `senalPerdida` state independent of `error`; `MENSAJE_SENAL_PERDIDA` constant exported; `vigilar`, `atender`, `iniciarDesde`, `terminar`, `recalcular` all correctly wired to set/clear the two flags per their distinct semantics. |
| `frontend/src/planeacion/ui/PanelNavegacion.jsx` | Distinct banner for `senalPerdida` with correct gating | ✓ VERIFIED | Banner at lines 166-171, gated on `senalPerdida && estado === ESTADOS.EN_MARCHA`, does not hide/replace other panel content (renders alongside `error`, `ofreceRecalcular`, progress bar). |

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|----|--------|---------|
| `posicion` (NavegacionContexto) | `rumboMovimiento` → `map.easeTo` bearing → user arrow | `useEffect` on `posicion?.lat/lng`, speed-conditioned `suavizarRumbo` call, camera effect reading `rumboMovimiento` | WIRED | Confirmed at lines 273-312 (calc) and 369-400 (camera effect apply). |
| `onDragStart` | `setSiguiendo(false)` → recentrar button → `setSiguiendo(true)` → camera useEffect | Direct callback wiring | WIRED | No alternate path resets `siguiendo`; camera effect (line 370) gated on `siguiendo`. |
| `navigator.geolocation.watchPosition` error callback | `senalPerdida` state → `PanelNavegacion` banner → recovery on next valid reading | `vigilar` → `setSenalPerdida(true)`; `atender` → `setSenalPerdida(false)` first line | WIRED | Confirmed distinct from `error`'s path (`iniciar`/`iniciarDesde` failure callbacks), which remains unchanged. |
| `MENSAJES_GEO` (NavegacionContexto) | Text shown in `PanelNavegacion` | `error` state → banner render | WIRED | `MENSAJES_GEO[1]` reaches the `error` banner via the `iniciar()` failure path; static trace confirmed no early return skips it. |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
|----------|---------------|--------|---------------------|--------|
| `rumboMovimiento` (camera bearing) | `velocidadRef`, `rumboMovRef` | Two consecutive real `posicion` samples from `watchPosition` | Yes — derived from actual GPS deltas, not a static default | ✓ FLOWING |
| `senalPerdida` | `watchPosition` error callback | Real geolocation API error events | Yes | ✓ FLOWING |
| `error` (GPS-01) | `getCurrentPosition`/`watchPosition` error `.code` mapped via `MENSAJES_GEO` | Real geolocation API error events | Yes | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| Listener add/remove symmetry (`deviceorientation`/`deviceorientationabsolute`) | `node -e "...LISTENERS_MATCH check..."` against `MapaNavegacionVivo.jsx` | `LISTENERS_MATCH` | ✓ PASS |
| Frontend build (syntax/reference integrity across all Phase 1 changes, including review fixes) | `cd frontend && npm run build` | `✓ 273 modules transformed... built in 11.14s`, no errors | ✓ PASS |
| `setSiguiendo` single-control-path audit (NAV-03 no-auto-reset invariant) | `grep -n "setSiguiendo" MapaNavegacionVivo.jsx` | 3 occurrences: `useState`, `onDragStart`, recentrar button — no others | ✓ PASS |
| Backend startup for live field test (VALID prerequisite, out of Phase 1 scope but blocking field human-check) | `node src/server.js` | Prisma `P1001`: `Can't reach database server at localhost:3308` | ✗ FAIL — confirmed pre-existing environment gap, not a Phase 1 regression (documented identically in both SUMMARY.md files; no file touched by this phase interacts with DB connectivity) |

### Probe Execution

No probes declared or conventional `scripts/*/tests/probe-*.sh` found for this phase — skipped (not a migration/tooling phase).

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|------------|-------------|--------|----------|
| NAV-01 | 01-01-PLAN.md | Cámara estable a pie, sin saltos al recalcular | ✓ SATISFIED (code); behavior deferred to human | Speed-conditioned smoothing present and wired; behavioral confirmation pending real-device test. |
| NAV-02 | 01-01-PLAN.md | Cámara estable en vehículo | ✓ SATISFIED (code); behavior deferred to human | Vehicle threshold + CR-02 timestamp-bug fix present and wired; behavioral confirmation pending. |
| NAV-03 | 01-01-PLAN.md | Seguimiento manual arrastrar/recentrar | ✓ SATISFIED | Single control path confirmed by exhaustive grep; UX feel deferred to human. |
| GPS-01 | 01-02-PLAN.md | Mensaje claro en permiso denegado | ✓ SATISFIED | Static trace confirms message reaches visible DOM element; visual polish deferred to human. |
| GPS-02 | 01-02-PLAN.md | Rumbo se congela con señal débil | ✓ SATISFIED (code); behavior deferred to human | Precision guard (30m) on both bearing calc and camera pan (post WR-01 fix); behavioral confirmation pending. |
| GPS-03 | 01-02-PLAN.md | Aviso claro de señal perdida en marcha | ✓ SATISFIED (code); behavior deferred to human | `senalPerdida` fully wired, CR-01 reused-context bug fixed; behavioral confirmation pending. |

No orphaned requirements — REQUIREMENTS.md maps exactly NAV-01/02/03 and GPS-01/02/03 to Phase 1, matching both plans' `requirements:` frontmatter.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| `frontend/src/planeacion/ui/MapaNavegacionVivo.jsx` | 450 | `haloVisible` uses hardcoded `25` instead of `PRECISION_DEGRADADA_M` (30) | ℹ️ Info | Documented in 01-REVIEW.md as IN-02, explicitly left unfixed (`fix_scope: critical_warning` excluded info-severity findings). Narrow band (25-30m) where halo and bearing-freeze disagree about GPS trust — cosmetic inconsistency, not a functional gap. |
| `frontend/src/planeacion/datos/NavegacionContexto.jsx` | 171-178 (`alLlegar`) | Does not call `setSenalPerdida(false)` on arrival | ℹ️ Info | Documented in 01-REVIEW.md as IN-01, explicitly left unfixed. Confirmed harmless: `PanelNavegacion.jsx`'s banner is gated on `estado === ESTADOS.EN_MARCHA`, which does not hold in `ESTADOS.LLEGADA`, so nothing renders regardless of the stale flag. |

No debt markers (`TBD`/`FIXME`/`XXX`) found in any file modified by this phase. No `TODO`/`HACK`/`PLACEHOLDER` found. No stub patterns (hardcoded empty renders, no-op handlers) found beyond legitimate guard clauses and non-blocking analytics catch handlers.

**Code review disposition:** `01-REVIEW.md` found 2 critical + 3 warning issues across the phase's files. `01-REVIEW-FIX.md` claims all 5 were fixed. This verification independently re-read the current code (not the claim) and confirms all 5 fixes are actually present and correct:
- CR-01 (stale `senalPerdida`/`ofreceRecalcular` on reused context) — confirmed fixed, `NavegacionContexto.jsx:289-290`
- CR-02 (stale timestamp corrupting velocity after degraded reading) — confirmed fixed, `MapaNavegacionVivo.jsx:305-308`
- WR-01 (camera still pans on noisy positions despite bearing freeze) — confirmed fixed, `MapaNavegacionVivo.jsx:379-394`
- WR-02 (stale `error` from failed recalculation never cleared) — confirmed fixed, `NavegacionContexto.jsx:365`
- WR-03 (speed/bearing refs not reset on reused-instance new trip) — confirmed fixed, `MapaNavegacionVivo.jsx:263-271`

The two Info-severity findings (IN-01, IN-02) were correctly left unfixed per the review's own stated scope and are non-blocking as analyzed above.

### Human Verification Required

See `human_verification` in frontmatter — 6 items covering NAV-01, NAV-02, NAV-03 (UX feel), GPS-01 (visual render), GPS-02, and GPS-03. These map directly to the `<verify><human-check>` blocks deferred by both 01-01-PLAN.md (Task 3) and 01-02-PLAN.md (Task 3) under `workflow.human_verify_mode: end-of-phase`, consolidated here as the single end-of-phase checkpoint.

**Environment blocker affecting the human checkpoint:** MySQL is unreachable at `localhost:3308` in this development environment (confirmed independently by this verifier — `node src/server.js` fails with Prisma `P1001`). This blocks the backend from serving `calcularRuta`/`recalcularRuta`, which all 6 human-verification scenarios require to start a live navigation. This is documented identically and consistently across both SUMMARY.md files as a pre-existing, environment-level gap — not a regression introduced by Phase 1's code changes (no file touched by either plan interacts with database connectivity). Whoever performs the end-of-phase field check must first confirm a reachable MySQL instance (locally or on the actual demo machine) before these scenarios can be executed.

### Gaps Summary

No code-level gaps. All 6 must-have truths (NAV-01/02/03, GPS-01/02/03) have their supporting artifacts present, substantive, and correctly wired, including five non-trivial defects (2 critical, 3 warning) caught by code review and independently confirmed fixed in the current codebase. The phase's only remaining risk is the un-run real-device field test for behavior-dependent truths — an expected, correctly-deferred gap per this project's `human_verify_mode: end-of-phase` policy, not a defect in the phase's deliverable. The pre-existing MySQL unavailability is a known infrastructure risk for the 2026-08-26 demo (already flagged in both SUMMARY.md files) that must be resolved before the human checkpoint — and before the demo itself — can proceed.

---

*Verified: 2026-08-25T21:00:00-05:00*
*Verifier: Claude (gsd-verifier)*
