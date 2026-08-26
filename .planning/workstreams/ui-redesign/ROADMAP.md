# Roadmap: Turismo Itagüí — Rediseño UI/UX mobile-first (v1.1)

## Overview

Este milestone convierte el frontend existente en una experiencia más clara, presentable y útil en móvil. El trabajo se organiza desde una base visual compartida hacia las pantallas de descubrimiento, después las vistas de planeación y las capas visuales alrededor de mapas, y finalmente una pasada de accesibilidad y responsive. Los motores de mapa, datos, GPS, cámara, routing y contratos API se conservan sin cambios.

## Phases

**Phase Numbering:**
- Integer phases (1–4): trabajo planificado de este milestone

- [x] **Phase 1: Fundación visual y UI-SPEC** — Sistema visual, componentes y accesibilidad base consistentes
- [x] **Phase 2: Descubrimiento y detalle mobile-first** — Inicio, explorador y ficha de sitio priorizan contenido y acción
- [x] **Phase 3: Planeación y capas visuales del mapa** — Planea, recorridos, agenda y contenedores de mapa son legibles sin tocar el engine
- [ ] **Phase 4: Pulido responsive y verificación** — Se eliminan desbordes, se valida accesibilidad y se demuestra que la lógica protegida no cambió

## Phase Details

### Phase 1: Fundación visual y UI-SPEC
**Goal**: Crear una gramática visual reutilizable que reduzca la sensación plana, mejore la jerarquía y deje accesibles los controles principales.
**Depends on**: Nothing (first phase)
**Requirements**: VIS-01, VIS-02, VIS-03, VIS-04, A11Y-01, A11Y-02, A11Y-03
**Success Criteria** (what must be TRUE):
  1. Tipografía, color, espacios, radios, bordes, elevaciones y estados interactivos salen de tokens y variantes compartidas, con una jerarquía visible entre acción primaria, contenido y metadatos.
  2. Botones, campos, chips, tarjetas, badges, avisos y estados vacíos tienen estados visuales consistentes y no dependen de una colección creciente de estilos inline.
  3. Los recorridos de teclado y foco visible funcionan en las acciones principales; los objetivos táctiles son cómodos y el contraste de texto/controles es verificable.
  4. Las animaciones respetan `prefers-reduced-motion` y los avisos/estados pueden entenderse sin depender únicamente de color o movimiento.
  5. Existe un `UI-SPEC.md` que documenta decisiones de composición, tokens, componentes, imágenes y guardas del mapa para las fases siguientes.
**Plans**: 01-01, 01-02

### Phase 2: Descubrimiento y detalle mobile-first
**Goal**: Hacer que una persona pueda entender el portal, encontrar un sitio y decidir visitarlo con menos fricción en el primer viewport móvil.
**Depends on**: Phase 1
**Requirements**: LAY-01, LAY-02, LAY-03, LAY-04, IMG-01, IMG-02, IMG-03
**Success Criteria** (what must be TRUE):
  1. Inicio presenta una propuesta clara, una imagen representativa y accesos primarios a explorar y planear sin que el usuario tenga que adivinar el siguiente paso.
  2. Explorador prioriza búsqueda, filtros y categorías, conserva el contexto al cambiar entre tarjetas/lista/mapa y mantiene controles utilizables en móvil.
  3. Ficha de sitio muestra imagen, nombre, categoría, ubicación, horarios y CTA principal con una jerarquía escaneable y acciones accesibles en móvil.
  4. Las variantes de imagen existentes se recortan según contexto, tienen fallback y textos alternativos adecuados sin cargar assets innecesariamente pesados.
  5. Las pantallas de esta fase funcionan en 320, 375, 768 y 1280 px sin overflow horizontal ni pérdida de contexto.
**Plans**: 02-01, 02-02, 02-03

### Phase 3: Planeación y capas visuales del mapa
**Goal**: Presentar planeación, recorridos, agenda y estados de mapa con una composición mobile-first que acompañe al motor existente sin cambiar su comportamiento.
**Depends on**: Phase 2
**Requirements**: LAY-05, MAP-01, MAP-02, MAP-03
**Success Criteria** (what must be TRUE):
  1. Planeación, recorridos y agenda comunican estado, progreso, fechas y próximos pasos mediante layouts escaneables en móvil y composiciones amplias en escritorio.
  2. Los mapas quedan integrados en contenedores, paneles, hojas inferiores o controles externos claros, conservando datos, cámara, GPS, rutas y eventos existentes.
  3. Los estados de carga, sin resultados, GPS degradado, ruta aproximada, error y navegación activa tienen una presentación consistente y no obstruyen la información esencial.
  4. Los controles de mapa/navegación tienen nombre accesible, estado visible y tamaño táctil suficiente, sin modificar los archivos de lógica protegidos.
**Plans**: 03-01, 03-02

### Phase 4: Pulido responsive y verificación
**Goal**: Cerrar inconsistencias visuales y demostrar que la experiencia final funciona en los breakpoints objetivo sin regresiones de lógica.
**Depends on**: Phase 3
**Requirements**: LAY-06, QA-01, QA-02
**Success Criteria** (what must be TRUE):
  1. Las rutas principales no presentan overflow horizontal, layout shift evidente ni texto ilegible en los viewports objetivo.
  2. Cada fase de UI tiene validación visual en móvil y escritorio, y el build/lint o comando de validación disponible queda ejecutado y documentado.
  3. La revisión de diff demuestra que no se modificaron `frontend/src/compartido/ui/Mapa.jsx`, `frontend/src/planeacion/ui/MapaNavegacionVivo.jsx`, `frontend/src/planeacion/datos/NavegacionContexto.jsx`, `frontend/src/planeacion/datos/navegacion-viva.js`, `frontend/src/sitios/ui/MapaSitios.jsx` ni `backend/src/modules/rutas/*`.
  4. La rama contiene únicamente cambios de UI/UX, estilos, assets/documentación y pruebas de presentación dentro del alcance aprobado.
**Plans**: 04-01, 04-02

## Progress

**Execution Order:**
Phases execute in numeric order: 1 → 2 → 3 → 4

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Fundación visual y UI-SPEC | 2/2 | Executed | 2026-08-25 |
| 2. Descubrimiento y detalle mobile-first | 3/3 | Executed | 2026-08-25 |
| 3. Planeación y capas visuales del mapa | 2/2 | Executed | 2026-08-25 |
| 4. Pulido responsive y verificación | 2/2 | Human UAT needed | - |

La implementación y verificación automatizada del milestone están completas.
La fase 4 permanece abierta únicamente para confirmar visualmente los
checkpoints responsive de `04-UAT.md` en el navegador.

## Protected Scope

La implementación puede cambiar la composición alrededor de los mapas y sus estilos externos, pero no debe editar el motor, estado, navegación, GPS, cámara, routing ni backend del mapa. Cualquier necesidad que requiera tocar esos archivos se documenta como bloqueo y no se resuelve dentro de este milestone.
