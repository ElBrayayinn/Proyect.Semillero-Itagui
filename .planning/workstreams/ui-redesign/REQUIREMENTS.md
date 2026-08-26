# Requirements: Turismo Itagüí — Rediseño UI/UX mobile-first

**Defined:** 2026-08-25
**Milestone:** v1.1 — Rediseño UI/UX mobile-first
**Core Value:** Un visitante puede descubrir un sitio, entender por qué visitarlo y comenzar su recorrido desde cualquier celular sin fricción visual ni de interacción.

## v1 Requirements

Requisitos para hacer el frontend más presentable, claro y usable en móvil sin alterar el comportamiento de mapas, GPS ni rutas.

### Sistema visual y componentes

- [ ] **VIS-01**: La aplicación usa una jerarquía tipográfica consistente para títulos, subtítulos, cuerpo, metadatos y acciones en todas las vistas principales.
- [ ] **VIS-02**: Los colores, espacios, radios, bordes, elevaciones y estados interactivos se centralizan en tokens reutilizables y producen una interfaz coherente sin depender de estilos inline repetidos.
- [ ] **VIS-03**: Botones, campos, chips, tarjetas, badges, estados vacíos, avisos y controles de navegación comparten variantes visuales y estados de hover, focus, pressed, disabled y loading.
- [ ] **VIS-04**: La interfaz comunica una jerarquía visual clara: una acción primaria por contexto, información secundaria agrupada y menos repetición de tarjetas blancas con la misma sombra.

### Arquitectura de pantallas y responsive

- [ ] **LAY-01**: En viewport móvil, la navegación principal, el título de sección y la acción primaria quedan visibles y utilizables sin depender de precisión motora fina ni scroll innecesario.
- [ ] **LAY-02**: La pantalla de inicio comunica el valor del portal, muestra una imagen representativa y permite llegar a explorar sitios o planear una ruta desde el primer viewport.
- [ ] **LAY-03**: El explorador prioriza búsqueda, filtros y categorías antes del listado; permite cambiar entre presentación de tarjetas/lista y mapa sin perder contexto ni estado visual.
- [ ] **LAY-04**: El detalle de sitio prioriza imagen, nombre, categoría, ubicación, horarios y CTA principal; en móvil las acciones relevantes permanecen accesibles mediante una barra o zona de acción adecuada.
- [ ] **LAY-05**: Planeación, recorridos y agenda presentan su estado, progreso, fechas y próximos pasos con una jerarquía escaneable en móvil y una composición más amplia en escritorio.
- [ ] **LAY-06**: Las vistas no generan overflow horizontal, saltos de layout ni contenido ilegible en 320, 375, 768 y 1280 píxeles de ancho.

### Mapas y estados operativos

- [ ] **MAP-01**: Las pantallas que contienen mapas mantienen el motor, datos, cámara, GPS, rutas y eventos existentes, pero presentan una composición mobile-first clara mediante contenedores, paneles, hojas inferiores o controles visuales externos.
- [ ] **MAP-02**: Los estados ya expuestos por la aplicación —cargando, sin resultados, GPS degradado, ruta aproximada, error y navegación activa— tienen una presentación visual consistente, legible y no obstructiva.
- [ ] **MAP-03**: Los controles relacionados con mapa y navegación tienen etiquetas comprensibles, estados visibles y tamaño táctil suficiente sin ocultar la información esencial del mapa.

### Imágenes y contenido visual

- [ ] **IMG-01**: Las imágenes existentes se usan con intención por contexto, con variantes horizontales/verticales, recortes previsibles, `object-position` adecuado y fallback cuando no cargan.
- [ ] **IMG-02**: Las imágenes informativas tienen texto alternativo útil y las imágenes decorativas no interfieren con la lectura; los textos visibles no dependen de una imagen para transmitir información crítica.
- [ ] **IMG-03**: El uso de assets mantiene tiempos de carga razonables mediante dimensiones, formatos y `loading` apropiados, sin introducir una librería visual o servicio externo innecesario.

### Accesibilidad y calidad percibida

- [ ] **A11Y-01**: Texto, iconos y controles alcanzan contraste suficiente para lectura normal y estados relevantes; ningún color de acción se usa como único indicador de estado.
- [ ] **A11Y-02**: Los elementos interactivos principales tienen foco visible, nombre accesible, orden de teclado razonable y área táctil mínima aproximada de 44 px.
- [ ] **A11Y-03**: La interfaz respeta `prefers-reduced-motion`, evita animaciones que distraigan durante navegación y mantiene mensajes de estado comprensibles para lectores de pantalla.
- [ ] **QA-01**: Cada fase de UI incluye verificación visual de las rutas afectadas en móvil y escritorio, además de build/lint o el comando de validación equivalente disponible en el proyecto.
- [ ] **QA-02**: La revisión final demuestra que los archivos de lógica protegida del mapa no fueron modificados y que no se introdujeron cambios de backend, API, routing, GPS o cámara.

## Future Requirements

Mejoras reconocidas pero fuera del milestone actual:

- **FUT-01**: Sistema de favoritos, colecciones personales o recomendaciones personalizadas.
- **FUT-02**: Rediseño de contenido editorial, nuevas fotografías originales o producción de ilustraciones adicionales.
- **FUT-03**: Aplicación nativa, modo offline completo o cambios de proveedor de mapas.
- **FUT-04**: Suite automatizada de regresión visual con snapshots y ejecución en múltiples dispositivos físicos.

## Out of Scope

| Feature | Reason |
|---------|--------|
| Cambiar `Mapa.jsx`, `MapaNavegacionVivo.jsx`, `MapaSitios.jsx`, `NavegacionContexto.jsx` o `navegacion-viva.js` | Son lógica/engine del mapa que Claude está estabilizando; la UI se resolverá alrededor de ellos. |
| Modificar backend, contratos API, routing, GPS, bearing, pitch o recálculo de rutas | El milestone es de presentación y UX; cambiar comportamiento pondría en riesgo la rama de estabilización. |
| Agregar funcionalidades de producto como favoritos, login, notificaciones o búsqueda avanzada | No son necesarias para corregir la presentación actual y ampliarían el alcance. |
| Sustituir el stack de React, Leaflet o MapLibre | La mejora debe aprovechar la arquitectura existente y reducir riesgo de integración. |
| Crear un rediseño separado que ignore el mapa real | La UI debe convivir con el mapa ya implementado y respetar sus estados operativos. |

## Traceability

Se completará al crear el roadmap.

| Requirement | Phase | Status |
|-------------|-------|--------|
| VIS-01 | Phase 1 | Pending |
| VIS-02 | Phase 1 | Pending |
| VIS-03 | Phase 1 | Pending |
| VIS-04 | Phase 1 | Pending |
| LAY-01 | Phase 2 | Pending |
| LAY-02 | Phase 2 | Pending |
| LAY-03 | Phase 2 | Pending |
| LAY-04 | Phase 2 | Pending |
| LAY-05 | Phase 3 | Pending |
| LAY-06 | Phase 4 | Pending |
| MAP-01 | Phase 3 | Pending |
| MAP-02 | Phase 3 | Pending |
| MAP-03 | Phase 3 | Pending |
| IMG-01 | Phase 2 | Pending |
| IMG-02 | Phase 2 | Pending |
| IMG-03 | Phase 2 | Pending |
| A11Y-01 | Phase 1 | Pending |
| A11Y-02 | Phase 1 | Pending |
| A11Y-03 | Phase 1 | Pending |
| QA-01 | Phase 4 | Pending |
| QA-02 | Phase 4 | Pending |

**Coverage:**
- v1 requirements: 21 total
- Mapped to phases: 21
- Unmapped: 0 ✓

---
*Requirements defined: 2026-08-25*
*Last updated: 2026-08-25 after milestone approval*
