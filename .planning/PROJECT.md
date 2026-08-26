# Turismo Itagüí (Semillero)

## What This Is

Portal turístico del municipio de Itagüí (proyecto de semillero/incubadora académica): catálogo de sitios turísticos, calendario de eventos y navegación GPS en tiempo real turn-by-turn vía ArcGIS/MapLibre (con fallback OSRM y mapas estáticos en Leaflet). Backend modular en Express + Prisma, frontend en React.

## Core Value

Un visitante puede llegar a un sitio turístico de Itagüí siguiendo indicaciones de navegación en vivo confiables — sin que la cámara pierda el rumbo, sin que el GPS falle en silencio.

## Requirements

### Validated

- ✓ Catálogo de sitios turísticos con detalle, fotos y categorías — existente
- ✓ Navegación GPS en vivo turn-by-turn vía ArcGIS/MapLibre, con fallback a OSRM/ruta aproximada — existente
- ✓ Mapas estáticos con Leaflet para catálogo de sitios y selección de ubicación — existente
- ✓ Recalculo automático de ruta al detectar desviación sostenida — existente
- ✓ Backend modular (rutas, sitios) con Prisma ORM y validación Zod — existente
- ✓ Cámara de seguimiento ya no resetea bearing/pitch en cada recálculo (commit `4684245`) — existente

### Active

<!-- Milestone actual: estabilizar la navegacion en vivo para la demo del 2026-08-26 -->

- [ ] Cámara de navegación mantiene bearing/pitch estable caminando y en vehículo, sin saltos ni giros bruscos
- [ ] Errores/degradación de GPS (permiso denegado, señal débil, indoor, pérdida de señal) muestran un mensaje claro al usuario en vez de fallar en silencio
- [ ] Cuando ArcGIS degrada a ruta aproximada (`rutaAproximada: true`), TODOS los mapas que dibujan la ruta (no solo `MapaNavegacionVivo.jsx`) muestran el aviso visual (línea punteada/gris), igual que ya hace `TrazadoRuta`
- [ ] Validación en campo (dispositivo real, caminando y en vehículo) sin fallos visibles antes de la demo

### Out of Scope

- Clave de producción `ARCGIS_API_KEY` real — requiere gestión externa con Esri, no resoluble en el plazo de un día; queda documentada como pendiente en `CONCERNS.md`
- Segunda clave de ArcGIS dedicada al basemap (separada de la de routing) — mismo motivo, gestión externa
- Suite de tests unitarios para `navegacion-viva.js` (bearing, distancia, ETA) — valioso pero no bloqueante para la demo; se prioriza estabilidad manual sobre cobertura automatizada esta vez
- Guía explicativa completa de permisos GPS/compass (tooltips, overlay iOS) — mejora de UX deseable pero no crítica para que la demo no falle

## Context

- Proyecto de "semillero" (incubadora académica) — repo `ElBrayayinn/Proyect.SemilleroI-Itagui`, rama `feature/mapa-real-leaflet`
- **Demo en vivo mañana (2026-08-26)**: caminando y en vehículo, con GPS y red reales — no simulado
- El codebase ya fue mapeado en `.planning/codebase/` (ver `CONCERNS.md` para el detalle completo de deuda técnica de navegación: bearing/pitch, listeners de orientación duplicados, throttle de recálculo, proyección de waypoints)
- El commit `4684245` (mismo día) ya resolvió que `fitBounds()` reseteara la cámara a norte-arriba en cada recálculo — este milestone continúa esa línea de estabilización
- Existe otro checkout local de un repo relacionado (`Downloads/Turismo-Itagui`, remoto `PR3S1G4zZ/Turismo-Arcgis`) que es un proyecto DISTINTO — no confundir ni mezclar planning entre ambos

## Constraints

- **Timeline**: Demo en vivo el 2026-08-26 — ventana de horas, no días. La prioridad es que nada se rompa en vivo, no cobertura exhaustiva.
- **Tech stack**: React 18 + `maplibre-gl`/`react-map-gl` para navegación viva, Leaflet para mapas estáticos, backend Express + Prisma — no se cambia de stack en este milestone.
- **Dependencia externa**: El routing de ArcGIS depende de crédito/API key configurada para desarrollo; sin key de producción las rutas degradan a aproximadas (comportamiento esperado y aceptado — debe verse bien, no ocultarse).
- **Validación**: Debe probarse en dispositivo real (celular) caminando y en vehículo, no solo en emulador/escritorio.

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Priorizar estabilidad de cámara/GPS sobre nueva funcionalidad | Demo en vivo mañana no puede fallar; funcionalidad nueva no sirve si la navegación se ve inestable | — Pending |
| Diferir clave ArcGIS de producción y suite de tests unitarios | Ambos requieren más tiempo del disponible antes de la demo (gestión externa / escritura de tests) | — Pending |

## Evolution

This document evolves at phase transitions and milestone boundaries.

**After each phase transition** (via `/gsd-transition`):
1. Requirements invalidated? → Move to Out of Scope with reason
2. Requirements validated? → Move to Validated with phase reference
3. New requirements emerged? → Add to Active
4. Decisions to log? → Add to Key Decisions
5. "What This Is" still accurate? → Update if drifted

**After each milestone** (via `/gsd-complete-milestone`):
1. Full review of all sections
2. Core Value check — still the right priority?
3. Audit Out of Scope — reasons still valid?
4. Update Context with current state

---
*Last updated: 2026-08-25 after initialization*
