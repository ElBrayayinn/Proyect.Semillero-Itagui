# Roadmap: Turismo Itagüí — Estabilización Navegación en Vivo (Demo 2026-08-26)

## Overview

Sprint de estabilización de un día para la demo en vivo de mañana. La navegación GPS turn-by-turn ya funciona (ArcGIS/MapLibre con fallback OSRM); este milestone no agrega funcionalidad nueva, corrige la fragilidad conocida en tres capas ordenadas por riesgo: primero la cámara y el GPS (lo que se ve/rompe más en campo), luego el aviso visual de ruta aproximada en los mapas que aún no lo muestran, y finalmente la validación de campo end-to-end caminando y en vehículo. Cada fase es alcanzable en horas, no días.

## Phases

**Phase Numbering:**

- Integer phases (1, 2, 3): Planned milestone work
- Decimal phases (2.1, 2.2): Urgent insertions (marked with INSERTED)

- [ ] **Phase 1: Estabilidad de Cámara y GPS** - La cámara de navegación y el manejo de errores GPS son confiables a pie y en vehículo
- [ ] **Phase 2: Aviso de Ruta Aproximada en Todos los Mapas** - Todo mapa que dibuja una ruta degradada lo comunica visualmente, no solo el mapa de navegación en vivo
- [ ] **Phase 3: Validación de Campo Pre-Demo** - La navegación fue probada de extremo a extremo en dispositivo real, caminando y en vehículo, sin fallos visibles

## Phase Details

### Phase 1: Estabilidad de Cámara y GPS

**Goal**: La cámara de navegación mantiene bearing/pitch estables (a pie y en vehículo) y los errores/degradación de GPS se comunican con claridad al usuario en vez de fallar en silencio
**Depends on**: Nothing (first phase)
**Requirements**: NAV-01, NAV-02, NAV-03, GPS-01, GPS-02, GPS-03
**Success Criteria** (what must be TRUE):

  1. Caminando con la navegación activa, la cámara sigue al usuario con bearing/pitch estables, sin saltos ni resets al recalcular ruta
  2. En vehículo (mayor velocidad, GPS más ruidoso), la cámara mantiene el rumbo sin giros bruscos ni oscilaciones erráticas
  3. El usuario puede arrastrar el mapa para desactivar el seguimiento de cámara y volver a centrarlo con un toque explícito
  4. Si se deniega el permiso de ubicación, aparece un mensaje claro indicando qué hacer (no un error crudo del navegador)
  5. Con señal GPS débil, indoor, o el usuario detenido, el rumbo se congela/suaviza en vez de rotar sin sentido; si la señal se pierde durante la navegación, se muestra un aviso claro en vez de dejar el mapa en un estado inconsistente

**Plans**: 1/2 plans executed
Plans:
**Wave 1**

- [x] 01-01-PLAN.md — Estabilidad de bearing/pitch de cámara a pie y en vehículo, verificación de wraparound 0/360° y ciclo de seguimiento manual (NAV-01, NAV-02, NAV-03)

**Wave 2** *(blocked on Wave 1 completion)*

- [ ] 01-02-PLAN.md — Distinción entre permiso denegado y pérdida de señal en marcha, congelado de rumbo con GPS de baja precisión (GPS-01, GPS-02, GPS-03)

### Phase 2: Aviso de Ruta Aproximada en Todos los Mapas

**Goal**: Cuando el backend marca una ruta como aproximada, cualquier mapa que la dibuje lo comunica visualmente, con el mismo criterio en toda la aplicación
**Depends on**: Phase 1
**Requirements**: RUTA-01, RUTA-02
**Success Criteria** (what must be TRUE):

  1. En `MapaNavegacionVivo.jsx`, una ruta con `rutaAproximada: true` sigue mostrando la línea punteada/gris de aviso tras los cambios de la Fase 1 (regresión verificada, no reintroducida)
  2. En los mapas estáticos con Leaflet (`MapaSitios.jsx`, `FichaSitio.jsx`), una ruta con `rutaAproximada: true` muestra el mismo aviso visual (línea punteada/gris) que ya usa `TrazadoRuta`

**Plans**: TBD

### Phase 3: Validación de Campo Pre-Demo

**Goal**: La navegación en vivo fue validada en dispositivo real, en las dos condiciones de la demo (caminando y en vehículo), sin fallos visibles
**Depends on**: Phase 2
**Requirements**: VALID-01, VALID-02
**Success Criteria** (what must be TRUE):

  1. Se completó una navegación de extremo a extremo caminando una ruta real en Itagüí, incluyendo al menos un recálculo por desviación, sin fallos visibles
  2. Se completó una navegación de extremo a extremo en vehículo (mayor velocidad de desplazamiento), sin fallos visibles
  3. Cualquier fallo encontrado durante la validación fue corregido o documentado como riesgo aceptado antes de la demo

**Plans**: TBD

## Progress

**Execution Order:**
Phases execute in numeric order: 1 → 2 → 3

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Estabilidad de Cámara y GPS | 1/2 | In Progress|  |
| 2. Aviso de Ruta Aproximada en Todos los Mapas | 0/TBD | Not started | - |
| 3. Validación de Campo Pre-Demo | 0/TBD | Not started | - |
