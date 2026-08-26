---
gsd_state_version: 1.0
current_phase: 01
current_phase_name: Estabilidad de Cámara y GPS
status: executing
stopped_at: Completed 01-01-PLAN.md
last_updated: "2026-08-26T01:27:56.115Z"
last_activity: 2026-08-25
last_activity_desc: Phase 01 execution started
state_head: 917ba8952f49152656a05a5f4a2d7dd5f1ae533d
progress:
  total_phases: 3
  completed_phases: 0
  total_plans: 2
  completed_plans: 1
  percent: 0
---

# Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-08-25)

**Core value:** Un visitante puede llegar a un sitio turístico de Itagüí siguiendo indicaciones de navegación en vivo confiables — sin que la cámara pierda el rumbo, sin que el GPS falle en silencio.
**Current focus:** Phase 01 — Estabilidad de Cámara y GPS

## Current Position

Phase: 01 (Estabilidad de Cámara y GPS) — EXECUTING
Plan: 2 of 2
Status: Ready to execute
Last activity: 2026-08-25 — Phase 01 execution started

Progress: [░░░░░░░░░░] 0%

## Performance Metrics

**Velocity:**

- Total plans completed: 0
- Average duration: - min
- Total execution time: 0 hours

**By Phase:**

| Phase | Plans | Total | Avg/Plan |
|-------|-------|-------|----------|
| - | - | - | - |

**Recent Trend:**

- Last 5 plans: -
- Trend: -

*Updated after each plan completion*
**Per-Plan Metrics:**

| Plan | Duration | Tasks | Files |
|------|----------|-------|-------|
| Phase 01 P01 | 25 min | 3 tasks | 1 files |

## Accumulated Context

### Decisions

Decisions are logged in PROJECT.md Key Decisions table.
Recent decisions affecting current work:

- Milestone kickoff: Priorizar estabilidad de cámara/GPS sobre nueva funcionalidad — demo en vivo mañana no puede fallar
- Milestone kickoff: Diferir clave ArcGIS de producción y suite de tests unitarios — fuera del plazo de un día
- Roadmap: Fases agrupadas por capa técnica (cámara/GPS → aviso de ruta aproximada → validación de campo), no por feature vertical, dado el timeline urgente y granularidad "coarse"
- [Phase 01]: Camara: factor de suavizado de rumbo y duracion de easeTo condicionados por velocidad estimada (0.5/300ms vehiculo >=15km/h, 0.35/600ms caminando) sin cambiar el default de suavizarRumbo

### Pending Todos

None yet.

### Blockers/Concerns

- [Phase 1] Áreas frágiles conocidas antes de tocar código: bearing/pitch de cámara (competencia entre GPS/compass/follow-mode), listeners de `deviceorientation` re-registrados sin dependencia estable, throttle de recálculo con ventana de 15s que puede bloquear un segundo recálculo si ArcGIS tarda. Ver `.planning/codebase/CONCERNS.md` para detalle línea por línea.
- [Phase 2] `MapaNavegacionVivo.jsx` ya dibuja línea punteada/gris para `rutaAproximada: true` (línea 442-451) — Fase 2 es principalmente auditar y replicar ese criterio en `MapaSitios.jsx`/`FichaSitio.jsx`, no reinventar el patrón visual.
- [Phase 3] Sin cobertura de tests automatizados para navegación (`navegacion-viva.js`) — validación de campo es manual por decisión explícita de scope; cualquier fallo debe documentarse aunque no se corrija antes de la demo.
- Backend no pudo arrancar en este entorno de desarrollo: MySQL inalcanzable en localhost:3308 (error Prisma). Bloquea la verificacion de campo end-to-end (Task 3 human-check) hasta confirmar conectividad MySQL en la maquina de la demo.

## Deferred Items

Items acknowledged and deferred at milestone close, most recent first:

| Category | Item | Status | Deferred At | Milestone |
|----------|------|--------|-------------|-----------|
| Config | `ARCGIS_API_KEY` de producción — requiere gestión externa con Esri | Deferred to v2 | Milestone kickoff | Estabilización Navegación en Vivo |
| Config | Segunda clave ArcGIS dedicada a basemap (domain-restricted) | Deferred to v2 | Milestone kickoff | Estabilización Navegación en Vivo |
| Quality | Tests unitarios para `navegacion-viva.js` (`metrosEntre`, `partirTrazado`, `rumboEntre`, `suavizarRumbo`) | Deferred to v2 | Milestone kickoff | Estabilización Navegación en Vivo |
| UX | Guía explicativa de permisos GPS/compass (tooltip, overlay iOS) | Deferred to v2 | Milestone kickoff | Estabilización Navegación en Vivo |

## Session Continuity

Last session: 2026-08-26T01:27:56.063Z
Stopped at: Completed 01-01-PLAN.md
Resume file: None
