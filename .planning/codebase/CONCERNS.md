# Codebase Concerns

<!-- refreshed: 2026-08-25 -->

**Analysis Date:** 2026-08-25

## Tech Debt

**API Key Configuration Not Set**
- Issue: `ARCGIS_API_KEY` is documented as optional but empty in production, causing all routes to degrade to straight-line approximations. The RECOMENDACION-MAPAS.md explicitly states this must be populated before production.
- Files: `backend/src/config/index.js` (line 52), `backend/src/modules/rutas/rutas.service.js` (line 112–119), `backend/src/modules/rutas/rutas.arcgis.js` (line 53)
- Impact: Navigation features work but provide inaccurate turn-by-turn directions, inaccurate distance/duration estimates, and no real street network compliance. Users see lines crossing buildings when routes degrade.
- Fix approach: Obtain ArcGIS API key from Esri, add to `.env` via `ARCGIS_API_KEY`, and monitor credit consumption monthly against the contract.

**Duplicate Basemap Credential Strategy**
- Issue: RECOMENDACION-MAPAS.md (§100–116) specifies two separate ArcGIS keys—one for server-side routing (never exposed) and one for client-side basemap tiles (domain-restricted). Currently only one key exists (routing), and the basemap key is not implemented.
- Files: `backend/src/modules/rutas/rutas.arcgis.js` (line 117–121), `frontend/src/planeacion/ui/MapaNavegacionVivo.jsx` (line 46–48, 57–68)
- Impact: Basemap tiles cannot be delivered with proper authentication; fallback to CARTO (line 44) masks the problem in development but production may expose ArcGIS routing credentials if a single key is reused.
- Fix approach: Generate a second ArcGIS key restricted to domain and basemap service, configure it in portal settings, and add client-side token refresh logic.

**Incomplete Implementation of Approximate Route Visualization**
- Issue: When `rutaAproximada: true`, the backend flags the route as degraded (line 160 in rutas.service.js), but the frontend does not consistently display visual warning. MapaNavegacionVivo.jsx correctly draws punteada/grey for approximate routes (line 446–449), but Leaflet-based maps and the "Cómo llegar" panel may not.
- Files: `frontend/src/planeacion/ui/MapaNavegacionVivo.jsx` (line 442–451), RECOMENDACION-MAPAS.md (§184–187)
- Impact: Users may follow a straight line over buildings/water as if it were a real street, misreading the navigation intent.
- Fix approach: Audit all route rendering (Leaflet maps in MapaSitios.jsx, FichaSitio.jsx) to apply dotted line and label when `rutaAproximada` is true.

## Known Bugs

**Camera Bearing/Pitch Reset on Route Recalculation (FIXED)**
- Symptoms: When the user deviates and the route recalculates, `fitBounds()` was called without explicit bearing/pitch, resetting the camera to 0° (north up, flat) just when the user needed stable, smooth camera motion.
- Files: `frontend/src/planeacion/ui/MapaNavegacionVivo.jsx` (line 341–356)
- Trigger: Deviation sustained 15+ seconds while following a route triggers automatic recalculation; manual recalculation also triggered the reset.
- Status: Fixed in commit 4684245 — fitBounds now only runs on initial route load or when the user has manually dragged the map (following mode off). Active following keeps bearing/pitch stable.

**Device Orientation Listener Not Removed Consistently**
- Symptoms: `deviceorientationabsolute` and `deviceorientation` listeners are added in MapaNavegacionVivo.jsx (line 279–280) but have no dependency array, so they are re-registered on every render. The cleanup function removes them (line 281–284), but if the component is re-created (e.g., switching to fullscreen and back), the old listeners may not fire if unmounting is delayed.
- Files: `frontend/src/planeacion/ui/MapaNavegacionVivo.jsx` (line 261–285)
- Trigger: Navigation view opened, closed, reopened; or concurrent permission requests.
- Workaround: Listeners are redundant anyway (one fires at a time), but battery drain is possible on devices accumulating multiple listeners.
- Fix approach: Add `[]` dependency array to the useEffect (already correct in code review, just verify). Do not rely on React's strict mode cleanup—test manual listener lifecycle.

## Security Considerations

**ArcGIS Token Exposure via URL**
- Risk: MapaNavegacionVivo.jsx constructs the ArcGIS basemap style URL with the token embedded (line 47), and the token is passed via query parameter to the basemap service. If the token is ever logged in browser DevTools or shared, it can be replayed. However, the frontend token is intended to be domain-restricted, and the routing token (ARCGIS_API_KEY in .env) is never exposed.
- Files: `frontend/src/planeacion/ui/MapaNavegacionVivo.jsx` (line 46–48, 296–303), `backend/src/modules/rutas/rutas.arcgis.js` (line 117–121)
- Current mitigation: Backend proxy handles the routing key (never sent to client). Basemap token is fetched from `/mapa/token` (not shown, assumed to apply domain restrictions at ArcGIS). OAuth token caching in rutas.arcgis.js rotates before expiry.
- Recommendations: 
  - Verify ArcGIS basemap key is created with "Restrict to domain" set to the production portal URL only.
  - Add CSP header to prevent embedding ArcGIS in iframes on untrusted domains.
  - Monitor token reuse patterns; consider short TTL (1 hour) for client tokens if credit drain is observed.

**GPS Position Sent to Server Only for Recalculation**
- Risk: User location is tracked by GPS in the browser and sent to the server only when recalculating; intermediate positions remain client-side. RECOMENDACION-MAPAS.md (§219–220) notes this is intentional privacy design. No privacy policy is documented to explain this to users.
- Files: `frontend/src/planeacion/datos/NavegacionContexto.jsx` (line 165–241), `frontend/src/planeacion/datos/navegacion-viva.js` (line 154–157)
- Current mitigation: GPS data is not persisted, sent, or logged in normal operation. Only deviation detection triggers a server call.
- Recommendations: Add privacy policy section explaining GPS usage is local-only except for route recalculation, and that recalculation records the bare lat/lng (no tracking history, just the current position).

## Performance Bottlenecks

**Full Geometry Projection on Every GPS Update**
- Problem: `partirTrazado()` in navegacion-viva.js (line 61–82) iterates over the entire geometry array (potentially hundreds of vertices) on every GPS reading (1–2 per second). For a long route or congested GPS stream, this accumulates.
- Files: `frontend/src/planeacion/datos/navegacion-viva.js` (line 61–82), `frontend/src/planeacion/datos/NavegacionContexto.jsx` (line 187)
- Cause: The function recalculates the closest vertex on every call; there is no spatial index or memory of the last-known position to narrow the search.
- Improvement path: 
  - If typical Itagüí routes have <500 vertices, current performance is acceptable (negligible CPU impact).
  - If future routes exceed 1000 vertices, implement a windowed search that starts from the last-known index ± N vertices instead of scanning the whole array.
  - Profile on a real device (low-end Android) during a 10-minute walk to confirm latency is unnoticeable before optimizing.

**Token Request on Component Mount**
- Problem: Every time MapaNavegacionVivo mounts (including fullscreen toggle), a fresh token is requested from `/mapa/token`. The promise is cached at module level (line 56), so repeated mounts in a single session re-use it, but the request logic has no request deduplication.
- Files: `frontend/src/planeacion/ui/MapaNavegacionVivo.jsx` (line 56–68)
- Cause: `pedirTokenBasemap()` does not abort in-flight requests if a second mount happens before the first resolves.
- Improvement path: Negligible in practice (token response is <50ms and already cached), but for robustness, use an AbortController to cancel stale requests if a new mount fires before the previous one completes.

## Fragile Areas

**Camera Movement During Navigation**
- Files: `frontend/src/planeacion/ui/MapaNavegacionVivo.jsx` (line 309–356, useMemo 287–290, rumboMovimento tracking 234–252)
- Why fragile: The camera is driven by three competing inputs—GPS position, bearing (calculated from movement vs. compass vs. last-known direction), and the map's follow mode (triggered by user drag). If any of these sources is noisy or delayed, the user experiences jitter, drift, or loss of heading.
  - Bearing calculation (line 106–123, `rumboEntre` and `suavizarRumbo`) depends on detecting movement >3m to update heading. If GPS is locked indoors or oscillating, the bearing freezes or jumps.
  - Device orientation events (line 267–277) may not fire on low-end devices or may have high latency on some browsers.
  - `easeTo()` duration is fixed at 600ms; if GPS updates arrive faster, the camera lags the position.
- Safe modification: 
  - Test bearing calculation with synthetic GPS data (e.g., a walk that crosses a street or turns a corner) to verify smooth transitions.
  - Profile compass latency on a test device; if >200ms, reduce smoothing factor (line 116) to 0.25 to prioritize responsiveness.
  - Add a "camera locked" visual indicator if bearing has not updated in >10 seconds (likely indoors).
- Test coverage: No unit tests found for rumbo calculations or camera transitions; navegacion-viva.js has no test file.

**Waypoint Projection Edge Cases**
- Files: `frontend/src/planeacion/datos/navegacion-viva.js` (line 61–82, `partirTrazado`)
- Why fragile:
  - If the geometry is self-intersecting (rare but possible in a complex network), the function returns the closest vertex globally, which may be on a different segment than where the user actually is.
  - If GPS is far outside the route (>1 km), `metrosEntre` still fires for every vertex, but the result is never used; no early termination.
  - `indicaciones` indices assume the instruction boundaries align with geometry vertices, but ArcGIS step endpoints may not align exactly if the path has many intermediate points.
- Safe modification: 
  - Add a guard: if the closest vertex distance is >200m, log a warning and do not update `instruccion` (user is likely not on the route).
  - Test with a route that loops back on itself (e.g., a route with a U-turn) and verify progress does not jump to the other leg.
- Test coverage: No integration tests for navigation on complex geometries.

**Route Recalculation Throttle Dependency**
- Files: `frontend/src/planeacion/datos/NavegacionContexto.jsx` (line 18, 225–238, 329–356)
- Why fragile: Automatic recalculation respects a minimum wait of `ESPERA_ENTRE_RECALCULOS_SEGUNDOS` (15 s) to avoid hammering ArcGIS. If the network is slow or ArcGIS is under load, a recalculation may take >15s to complete. If the user deviates again during that window, the recalculation is skipped, and the user is told "recalculating" but no request fires.
- Safe modification: 
  - Separate the "I saw a deviation" timestamp from the "last successful recalculation" timestamp.
  - Allow a new recalculation to fire if 30s have passed since the first deviation, even if the previous one is still in flight.
  - Test with a simulated slow network (e.g., 2G throttling) and verify the UI does not deadlock.
- Test coverage: No test coverage for concurrent recalculation scenarios.

## Scaling Limits

**Hard Limit on Route Optimization**
- Current capacity: The order optimization (rutas.orden.js) uses a greedy nearest-neighbor heuristic that scales O(n²) for n paradas. For 50+ stops, the heuristic degrades and ArcGIS's `findBestSequence` is the only accurate path.
- Limit: If ArcGIS is unavailable and there are >50 stops, the greedy optimization will be noticeably suboptimal, potentially adding 30%+ to the tour length.
- Scaling path: 
  - Current limit is not enforced (the UI may allow >50 stops). Add a validation in `optimizar()` to reject >50 stops when ArcGIS is unavailable.
  - If Itagüí tourism routes grow, consider a better heuristic (e.g., Christofides or LKH library) or negotiate a higher ArcGIS credit allotment for optimized routing.

**Cache Key Sensitivity**
- Current capacity: Routes are cached by origin (3 decimal places ≈ 110 m precision), destination, and mode. In a busy portal, cache hit rate depends on user density and routing patterns. No metrics are collected on cache efficiency.
- Limit: If many users start from different locations in a 110 m radius, cache misses are high, and ArcGIS credit consumption grows.
- Scaling path: Monitor actual cache hit ratio after launch. If <50%, adjust `DECIMALES_ORIGEN` to 2 (1.1 km precision) or add a geographic cluster-based cache layer.

## Dependencies at Risk

**MapLibre GL Version**
- Risk: `react-map-gl@^8.1.2` and `maplibre-gl@^5.24.0` are recent and maintained, but MapLibre GL is a WebGL library that may have issues on low-end or older devices. The fallback CARTO basemap (line 44) is a raster layer without 3D/rotation support.
- Files: `frontend/src/planeacion/ui/MapaNavegacionVivo.jsx` (line 26, 44), `frontend/package.json` (line 15, 19)
- Impact: If MapLibre fails to load (bad GPU driver, old browser), the map is blank until ArcGIS is disabled and CARTO takes over (automatic via `onError` line 395–404).
- Mitigation: RECOMENDACION-MAPAS.md (line 146–149) already notes MapLibre weight; Leaflet is the fallback for other maps. Only the live navigation map uses MapLibre.
- Recommendations: Monitor error logs for MapLibre load failures; if >5% of sessions hit the fallback, consider reducing pitch/bearing animations or pre-loading the fallback basemap.

**ArcGIS Endpoint URLs Hardcoded**
- Risk: Route and matrix service URLs are hardcoded defaults in config (rutas.arcgis.js line 60–67). If Esri changes the API version or endpoint, the portal breaks without a code change.
- Files: `backend/src/config/index.js` (line 60–67)
- Impact: Mid-level risk; Esri tends to maintain backward compatibility, but no documentation specifies what happens if the World_Route service is deprecated.
- Recommendations: 
  - Add integration tests that verify the endpoint is reachable and responds with valid structure.
  - Document the version (currently World/Route/NAServer/Route_World) and expected response schema in a comment.
  - Set up a monthly smoke test to verify the endpoint is alive.

## Missing Critical Features

**No User Guidance for Compass Permission on iOS**
- Problem: iOS 13+ requires explicit permission to use device compass/orientation. MapaNavegacionVivo detects this (line 262–264) and disables compass-based heading, but the user is not told why the arrow stops rotating when stationary.
- Blocks: Users on iOS cannot see compass heading; they only see the last movement direction, which is less useful when standing still at an intersection.
- Fix approach: Add a help overlay or tooltip explaining "Allow Motion on the system settings to use compass when stopped" only on iOS. Alternatively, show a "compass locked" icon when heading is unavailable but moving slowly.

**No Test Coverage for Navigation Module**
- Problem: `navegacion-viva.js` contains critical calculations (distance, bearing, progress, ETA) with no unit tests. `NavegacionContexto.jsx` orchestrates complex GPS and recalculation logic with no integration tests.
- Blocks: Changes to bearing smoothing, deviation detection, or waypoint projection cannot be validated without manual testing.
- Risk: High — a future refactoring could introduce subtle bugs in turn detection or ETA calculation.
- Priority: High — at minimum, unit tests for `metrosEntre()`, `partirTrazado()`, `rumboEntre()`, and `suavizarRumbo()` should exist before any user-facing navigation testing.

**No Explicit Geolocation Permission UX**
- Problem: The modal in ModalUbicacion.jsx asks for geolocation permission but does not explain why it's needed or what data is collected. The system permission dialog is the only explanation users see.
- Blocks: Users may deny permission without understanding the feature's benefit, leading to low adoption of live navigation.
- Fix approach: Enhance the pre-permission modal to include a brief explanation: "We'll use your location to guide you turn-by-turn to the destination. Your location stays on your phone—we only ask for it when recalculating your route."

---

## Summary

The live navigation system (routes + GPS + real-time camera) is feature-complete but carries technical debt in three areas:

1. **Configuration:** ArcGIS API key missing; basemap credential strategy incomplete. Both are documented in RECOMENDACION-MAPAS.md and ready to implement.
2. **Fragility:** Camera bearing, waypoint projection, and recalculation throttling have edge cases that work in sunny-day scenarios but may degrade under network loss, GPS congestion, or atypical user behavior. No automated tests exist to catch regressions.
3. **User Guidance:** Permission prompts and approximate-route labels are incomplete, creating potential for user confusion.

The codebase is production-ready functionally but should resolve the configuration issues and add core navigation tests before volume testing with real users.

---

*Concerns audit: 2026-08-25*
