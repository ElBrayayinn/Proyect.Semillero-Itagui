---
phase: 01-estabilidad-de-c-mara-y-gps
reviewed: 2026-08-25T20:43:35-05:00
depth: standard
files_reviewed: 3
files_reviewed_list:
  - frontend/src/planeacion/ui/MapaNavegacionVivo.jsx
  - frontend/src/planeacion/datos/NavegacionContexto.jsx
  - frontend/src/planeacion/ui/PanelNavegacion.jsx
findings:
  critical: 2
  warning: 3
  info: 2
  total: 7
status: issues_found
---

# Phase 01: Code Review Report

**Reviewed:** 2026-08-25T20:43:35-05:00
**Depth:** standard
**Files Reviewed:** 3
**Status:** issues_found

## Summary

Reviewed the two features from this phase: (1) speed-conditioned camera bearing smoothing/`easeTo` duration in `MapaNavegacionVivo.jsx`, and (2) the `senalPerdida` GPS-signal-loss state added to `NavegacionContexto.jsx`, its banner in `PanelNavegacion.jsx`, and the precision-gated bearing freeze in `MapaNavegacionVivo.jsx`.

The `senalPerdida`/`error` distinction is well-designed at the type level (separate flags, separate meanings, correct gating in the watcher's error callback vs. the initial-permission error paths), and listener cleanup for `watchPosition`/`deviceorientation` is symmetric. However, tracing the full lifecycle turned up a real state-machine gap: `senalPerdida` (and `ofreceRecalcular`) are never reset when a **new** navigation starts via `iniciarDesde`/`iniciar` while the context is reused across sites (the documented, supported flow — "el panel conserva su estado si el usuario navega dentro del portal"). A stale `senalPerdida: true` from a prior trip will show the "lost GPS signal" banner immediately on a freshly started, healthy trip.

Separately, the precision-degraded-GPS branch in `MapaNavegacionVivo.jsx`'s bearing-tracking effect has a timestamp bookkeeping bug that corrupts the velocity estimate (and therefore the vehicle/pedestrian camera-duration heuristic from 01-01) the first time a confiable reading arrives after one or more degraded readings.

## Critical Issues

### CR-01: `senalPerdida`/`ofreceRecalcular` not reset when a new navigation starts on a reused context

**File:** `frontend/src/planeacion/datos/NavegacionContexto.jsx:285-317`
**Issue:** `iniciarDesde` (called by both `iniciar` and `alElegirPunto` in `FichaSitio.jsx`) resets `error`, `estado`, `destino`, `ruta`, `tramos`, `instruccion`, and all the timing refs — but never calls `setSenalPerdida(false)` or `setOfreceRecalcular(false)`. The context's own docstring (lines 30-34) states the design intent explicitly: the provider survives navigating to a different site's `FichaSitio` and starting a new leg without ever calling `terminar()`. `FichaSitio.jsx` confirms this is reachable: `irAlSitio`/`alElegirPunto` call `navegacion.iniciar(...)`/`iniciarDesde(...)` directly, with no call to `terminar()` first.

Reproduction: start navigating to site A, let the GPS watcher fire its error callback once (`senalPerdida` → `true`, e.g. a momentary indoor dropout), then — without closing the panel — go to site B's page and start navigation there. `PanelNavegacion.jsx` will immediately render `MENSAJE_SENAL_PERDIDA` ("Perdimos tu señal de GPS...") for the brand-new trip to B, even though `iniciarDesde` just received a valid, fresh position (line 300, `setPosicion(origen)`) and the new `watchPosition` hasn't even had a chance to fire yet. The false "signal lost" banner will persist until the next successful `atender()` tick clears it (which may take several seconds, or never, if the new watcher's first callback is itself an error).

**Fix:**
```javascript
const iniciarDesde = useCallback(
  async (origen, sitio, modoElegido = 'PIE') => {
    setEstado(ESTADOS.CALCULANDO)
    setError(null)
    setSenalPerdida(false)
    setOfreceRecalcular(false)
    setModo(modoElegido)
    // ...resto igual
```

---

### CR-02: Stale `ultimaMuestraTiempoRef` corrupts velocity estimate after a degraded-precision reading

**File:** `frontend/src/planeacion/ui/MapaNavegacionVivo.jsx:257-288`
**Issue:** In the bearing-of-travel effect, when `precisionConfiable` is `false` (line 272), the `else` branch (line 283-285) updates `ultimaMuestraRef.current` but does **not** update `ultimaMuestraTiempoRef.current`. On the next reading where precision recovers and `metros > 3`, `segundosTranscurridos` (line 275) is computed as `(ahora - ultimaMuestraTiempoRef.current) / 1000` — using a timestamp from before the degraded reading(s), which can be several GPS ticks old. This artificially inflates `segundosTranscurridos`, which deflates `velocidadRef.current = metros / segundosTranscurridos` (line 276). Since `velocidadRef.current` directly drives both the vehicle/pedestrian threshold for camera `easeTo` duration (line 354, added in 01-01) and the bearing-smoothing factor (line 277), a burst of degraded-precision readings followed by a recovery can cause the code to systematically under-estimate speed right when it matters most — e.g., failing to detect "in a vehicle" after emerging from underneath an overpass or a covered area, and using the slower/more-aggressive-smoothing pedestrian camera settings instead. This is exactly the regression-risk seam between 01-01 (speed-conditioned camera) and 01-02 (precision gating) called out in the review brief.
**Fix:**
```javascript
} else {
  if (metros !== null && metros > 3) {
    ultimaMuestraRef.current = actual
    // No se actualiza el tiempo aquí a propósito NO -- sí hay que actualizarlo,
    // o la próxima lectura confiable calculará una velocidad falsa.
  }
  setEnMovimiento(false)
}
```
Concretely: also set `ultimaMuestraTiempoRef.current = Date.now()` whenever `ultimaMuestraRef.current` is updated in the `else` branch, so the next confiable reading measures elapsed time from the last *sample point*, not from the last *confiable* sample. (Alternatively, don't update `ultimaMuestraRef.current` at all during degraded precision, so both position and time references stay paired — the comment at lines 267-271 argues for updating the position ref "so as not to lose it when signal improves," but that reasoning doesn't extend to leaving the timestamp behind.)

## Warnings

### WR-01: Precision-gated bearing freeze does not stop camera re-centering on noisy positions

**File:** `frontend/src/planeacion/ui/MapaNavegacionVivo.jsx:345-367`
**Issue:** The camera-following effect depends on `posicion?.lat, posicion?.lng` (line 367) and unconditionally calls `map.easeTo({ center: [posicion.lng, posicion.lat], ... })` on every position change, regardless of `posicion.precision`. The 01-02 precision gate only freezes `rumboMovimiento` (the bearing input used at line 357); it does not gate the `center` the camera pans to. So during a degraded-precision GPS burst (the exact scenario the freeze was built for — "indoor/GPS débil"), the arrow's rotation stays stable but the map will still visibly pan/re-center to each noisy reading, which is the same jitter the feature is meant to hide from the visitant. Given the phase's stated core value ("sin que la cámara pierda el rumbo"), a user under degraded GPS will still see camera jump even though the bearing looks stable — likely to read as "still buggy" in the live demo despite the fix.
**Fix:** Either skip the `easeTo` call entirely (or use a much longer/softer duration) when `posicion.precision > PRECISION_DEGRADADA_M`, e.g.:
```javascript
if (enSeguimiento) {
  const degradada = posicion.precision > PRECISION_DEGRADADA_M
  const duracionCamara = degradada
    ? 1500
    : velocidadRef.current * 3.6 >= VELOCIDAD_VEHICULO_KMH ? 300 : 600
  map.easeTo({
    center: [posicion.lng, posicion.lat],
    bearing: rumboMovimiento ?? map.getBearing(),
    pitch: PITCH_NAVEGACION,
    zoom: Math.max(map.getZoom(), ZOOM_NAVEGACION),
    duration: duracionCamara,
  })
}
```

### WR-02: `error` from a failed recalculation is never cleared while navigation continues, and coexists ambiguously with `senalPerdida`

**File:** `frontend/src/planeacion/datos/NavegacionContexto.jsx:355-382`, `frontend/src/planeacion/ui/PanelNavegacion.jsx:155-171`
**Issue:** `recalcular()`'s catch block (line 378) sets `error` but nothing ever clears it again while `estado` stays `EN_MARCHA` — `atender()` only clears `senalPerdida`, not `error` (the two flags were deliberately made independent, per the design comment at lines 76-79). If a mid-route recalculation fails once (e.g., transient ArcGIS error), `PanelNavegacion.jsx` will render the generic `error` banner (line 155-160) for the rest of the trip, stacked on top of (or alternating confusingly with) the `senalPerdida` banner if GPS also degrades later, and on top of the `ofreceRecalcular` "recalculating…" banner if another desvío is detected. There is no user-facing way to dismiss it, and a subsequent *successful* recalculation doesn't clear it either. This predates this phase's `senalPerdida` work but is now more visible because the panel can show three overlapping alert-style banners (`error`, `senalPerdida`, `ofreceRecalcular`) simultaneously with no visual hierarchy or mutual exclusion.
**Fix:** Clear `error` at the top of a successful `recalcular()` (and/or gate the `error` banner to only apply pre-`EN_MARCHA`, mirroring how `senalPerdida` is explicitly gated to `estado === ESTADOS.EN_MARCHA` in the panel):
```javascript
const recalcular = useCallback(async () => {
  if (!posicion || !destino) return
  setOfreceRecalcular(true)
  setError(null) // limpiar cualquier fallo de recálculo anterior
  ...
```

### WR-03: Speed/bearing tracking refs are not reset when a new navigation starts on a reused `MapaNavegacionVivo` instance

**File:** `frontend/src/planeacion/ui/MapaNavegacionVivo.jsx:247-256`
**Issue:** `ultimaMuestraRef`, `ultimaMuestraTiempoRef`, `rumboMovRef`, `velocidadRef`, `rumboMovimiento`, and `enMovimiento` all persist across a `terminar()` → new `iniciar()`/`iniciarDesde()` cycle if `MapaNavegacionVivo` stays mounted (it's rendered by the persistent `PanelNavegacion`, matching the same reused-context scenario as CR-01). The first position update of the new trip will be compared against `ultimaMuestraRef.current` from the *previous* trip's last known position, producing one spurious large-`metros` bearing/speed sample. This self-corrects after one GPS tick (unlike CR-01, which can persist), so it's lower severity, but it's the same missing-reset pattern as CR-01 and is worth fixing in the same pass since both stem from the map/context not fully re-initializing per trip.
**Fix:** Reset `ultimaMuestraRef.current = null`, `ultimaMuestraTiempoRef.current = null`, `rumboMovRef.current = null`, `velocidadRef.current = 0`, `setRumboMovimiento(null)`, `setEnMovimiento(false)` whenever `estado` transitions away from `EN_MARCHA`/back to `CALCULANDO` (e.g., an effect keyed on `estado === ESTADOS.CALCULANDO`), or expose a `key`/reset signal from the context that `MapaNavegacionVivo` can watch.

## Info

### IN-01: `alLlegar` does not clear `senalPerdida`

**File:** `frontend/src/planeacion/datos/NavegacionContexto.jsx:171-178`
**Issue:** If the GPS watcher's error callback fires (`setSenalPerdida(true)`) on the same tick the visitant crosses the arrival threshold, `alLlegar` transitions to `ESTADOS.LLEGADA` without resetting `senalPerdida`. Currently harmless because `PanelNavegacion.jsx` gates the banner on `estado === ESTADOS.EN_MARCHA` (line 166), so nothing renders in `LLEGADA`. But combined with CR-01 (no reset in `iniciarDesde`), this is one more path that leaves the flag dangling into the next trip. Worth closing alongside CR-01's fix for defense in depth.
**Fix:** Add `setSenalPerdida(false)` inside `alLlegar`, consistent with `terminar()` already doing so.

### IN-02: `haloVisible` precision threshold (25m) differs from bearing-freeze threshold (30m) with no stated reason

**File:** `frontend/src/planeacion/ui/MapaNavegacionVivo.jsx:52,417`
**Issue:** `PRECISION_DEGRADADA_M = 30` gates the bearing freeze, while the accuracy halo visibility check at line 417 uses a hardcoded `25` instead of reusing the same constant or a related one. Between 25m and 30m precision, the halo is shown (implying "this reading might be off by this radius") while the bearing is still treated as trustworthy enough to steer the arrow — a narrow band where the two indicators disagree about how much to trust the same reading. Likely fine in practice but the magic number and the unexplained gap between the two thresholds is worth a comment or consolidation.
**Fix:** Either reuse `PRECISION_DEGRADADA_M` for both checks, or add a one-line comment explaining why the halo and the bearing-freeze use different cutoffs.

---

_Reviewed: 2026-08-25T20:43:35-05:00_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
