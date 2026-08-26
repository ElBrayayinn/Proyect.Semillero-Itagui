---
phase: 01-estabilidad-de-c-mara-y-gps
fixed_at: 2026-08-26T01:55:00-05:00
review_path: .planning/phases/01-estabilidad-de-c-mara-y-gps/01-REVIEW.md
iteration: 1
findings_in_scope: 5
fixed: 5
skipped: 0
status: all_fixed
---

# Phase 01: Code Review Fix Report

**Fixed at:** 2026-08-26T01:55:00-05:00
**Source review:** .planning/phases/01-estabilidad-de-c-mara-y-gps/01-REVIEW.md
**Iteration:** 1

**Summary:**
- Findings in scope: 5 (CR-01, CR-02, WR-01, WR-02, WR-03 — `fix_scope: critical_warning`)
- Fixed: 5
- Skipped: 0

Info findings IN-01 and IN-02 were left untouched per `fix_scope: critical_warning` (not included in this pass).

**Verification environment:** All fixes were made and syntax/structure-verified (Tier 1 re-read; Tier 3 fallback — these are plain `.jsx` files with no TypeScript/ESLint config, so no automated syntax checker applies per-file) inside an isolated git worktree (`gsd-reviewfix/01-<pid>`, since removed). The worktree branch was fast-forwarded into `feature/mapa-real-leaflet` in the main checkout, and `npm run build` (Vite) was run **in the main checkout** (which has `node_modules`) against the fast-forwarded tree — this is the numbers/build result a reader sees in the current working tree, not a state that only existed in a now-deleted worktree.

## Fixed Issues

### CR-01: `senalPerdida`/`ofreceRecalcular` not reset when a new navigation starts on a reused context

**Files modified:** `frontend/src/planeacion/datos/NavegacionContexto.jsx`
**Commit:** `87bf4dc`
**Applied fix:** Added `setSenalPerdida(false)` and `setOfreceRecalcular(false)` to the top of `iniciarDesde`, alongside the existing `setError(null)`, so a freshly started trip (including the reused-context flow via `iniciar`/`alElegirPunto`) never inherits a stale "signal lost" or "recalculating" flag from a prior trip.

*Note: this commit also contains the WR-02 fix (see below) — both land in the same file with adjacent, non-conflicting hunks, and `git commit <pathspec>` in this environment stages all working-tree changes to that path rather than only a partial hunk, so the two fixes were captured together in one commit rather than split into two. Both changes were independently verified (Tier 1 re-read) before committing.*

### CR-02: Stale `ultimaMuestraTiempoRef` corrupts velocity estimate after a degraded-precision reading

**Files modified:** `frontend/src/planeacion/ui/MapaNavegacionVivo.jsx`
**Commit:** `0fe1325`
**Applied fix:** In the bearing-of-travel effect's `else` branch (degraded-precision path), `ultimaMuestraTiempoRef.current` is now updated to `Date.now()` alongside `ultimaMuestraRef.current` whenever the position ref is updated. This keeps the position and time references paired, so the next confiable reading measures elapsed time from the last *sample point* rather than from a stale pre-degradation timestamp — preventing the velocity estimate (which drives both the vehicle/pedestrian camera duration and the bearing-smoothing factor) from being artificially deflated after a burst of degraded GPS readings.

### WR-01: Precision-gated bearing freeze does not stop camera re-centering on noisy positions

**Files modified:** `frontend/src/planeacion/ui/MapaNavegacionVivo.jsx`
**Commit:** `956d074`
**Applied fix:** The camera-following effect now checks `posicion.precision > PRECISION_DEGRADADA_M` and uses a long, soft `easeTo` duration (1500ms) when precision is degraded, instead of the normal vehicle/pedestrian duration (300ms/600ms). This absorbs GPS jitter in the camera's pan/center the same way the existing bearing freeze already absorbs it in rotation, so a degraded-GPS burst no longer visibly "shakes" the map even though the bearing stays stable.

### WR-02: `error` from a failed recalculation is never cleared while navigation continues

**Files modified:** `frontend/src/planeacion/datos/NavegacionContexto.jsx`
**Commit:** `87bf4dc` (combined with CR-01 — see note above)
**Applied fix:** Added `setError(null)` at the top of `recalcular()`, right after `setOfreceRecalcular(true)`, so a stale error from a previous failed recalculation attempt is cleared as soon as a new recalculation attempt starts — meaning a subsequent successful recalculation no longer leaves the old error banner stuck on screen for the rest of the trip.

### WR-03: Speed/bearing tracking refs are not reset when a new navigation starts on a reused `MapaNavegacionVivo` instance

**Files modified:** `frontend/src/planeacion/ui/MapaNavegacionVivo.jsx`
**Commit:** `5911afb`
**Applied fix:** Added a new `useEffect` keyed on `estado`, which resets `ultimaMuestraRef.current`, `ultimaMuestraTiempoRef.current`, `rumboMovRef.current`, `velocidadRef.current`, `rumboMovimiento`, and `enMovimiento` whenever `estado` transitions to `ESTADOS.CALCULANDO` (i.e., every navigation start/restart, including the reused-context scenario). This prevents the first position sample of a new trip from being compared against stale position/velocity state left over from the previous trip.

## Skipped Issues

None — all in-scope findings (CR-01, CR-02, WR-01, WR-02, WR-03) were fixed.

## Build Verification

`cd frontend && npm run build` (Vite) was run in the main checkout after fast-forwarding the fix commits onto `feature/mapa-real-leaflet`:

```
✓ 273 modules transformed.
dist/index.html                       0.79 kB │ gzip:   0.46 kB
dist/assets/index-C5jaiIoj.css       178.70 kB │ gzip:  34.31 kB
dist/assets/index-DnYoRGtW.js        802.05 kB │ gzip: 227.59 kB
dist/assets/maplibre-gl-CcAml6Fc.js 1,053.93 kB │ gzip: 284.93 kB
✓ built in 11.70s
```

Build succeeded with no errors. The chunk-size warning for `maplibre-gl` is pre-existing (large third-party dependency) and unrelated to these fixes.

---

_Fixed: 2026-08-26T01:55:00-05:00_
_Fixer: Claude (gsd-code-fixer)_
_Iteration: 1_
