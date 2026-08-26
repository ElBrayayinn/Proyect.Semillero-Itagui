# Requirements: Turismo Itagüí (Semillero) — Navegación en Vivo

**Defined:** 2026-08-25
**Core Value:** Un visitante puede llegar a un sitio turístico de Itagüí siguiendo indicaciones de navegación en vivo confiables — sin que la cámara pierda el rumbo, sin que el GPS falle en silencio.

## v1 Requirements

Requisitos para la demo en vivo del 2026-08-26. Cada uno se mapea a fases del roadmap.

### Cámara de Navegación

- [x] **NAV-01**: La cámara mantiene bearing y pitch estables durante navegación a pie, sin saltos ni resets al recalcular ruta
- [x] **NAV-02**: La cámara mantiene bearing y pitch estables durante navegación en vehículo (mayor velocidad, GPS potencialmente más ruidoso)
- [x] **NAV-03**: El usuario puede desactivar el seguimiento de cámara arrastrando el mapa y volver a activarlo/centrar con un toque explícito

### Confiabilidad de GPS

- [x] **GPS-01**: Si el usuario deniega el permiso de ubicación, se muestra un mensaje claro explicando qué hacer (no un error crudo del navegador)
- [x] **GPS-02**: Si la señal GPS es débil, indoor o el usuario está detenido, el rumbo no salta erráticamente (se congela/suaviza en vez de rotar sin sentido)
- [x] **GPS-03**: Si se pierde la señal GPS durante la navegación, el usuario ve un aviso claro en vez de que el mapa quede en un estado inconsistente

### Aviso de Ruta Aproximada

- [ ] **RUTA-01**: Cuando el backend marca `rutaAproximada: true`, el mapa de navegación en vivo (`MapaNavegacionVivo.jsx`) muestra la línea punteada/gris de aviso (ya implementado — verificar que sigue funcionando tras los cambios de esta iteración)
- [ ] **RUTA-02**: Cuando el backend marca `rutaAproximada: true`, los mapas estáticos con Leaflet (`MapaSitios.jsx`, `FichaSitio.jsx`) también muestran el aviso visual de ruta aproximada, igual criterio que `TrazadoRuta`

### Validación de Campo

- [ ] **VALID-01**: Navegación probada de extremo a extremo caminando una ruta real en Itagüí, incluyendo al menos un recálculo por desviación, sin fallos visibles
- [ ] **VALID-02**: Navegación probada de extremo a extremo en vehículo (mayor velocidad de desplazamiento), sin fallos visibles

## v2 Requirements

Reconocidos pero diferidos — no bloquean la demo de mañana.

### Configuración ArcGIS

- **CONFIG-01**: Configurar `ARCGIS_API_KEY` de producción (requiere gestión externa con Esri)
- **CONFIG-02**: Clave de ArcGIS separada y restringida a dominio para el basemap (distinta de la de routing)

### Calidad

- **TEST-01**: Tests unitarios para `navegacion-viva.js` (`metrosEntre`, `partirTrazado`, `rumboEntre`, `suavizarRumbo`)

### Experiencia de Usuario

- **UX-01**: Guía explicativa de permisos de GPS/compass (tooltip pre-permiso, overlay específico para brújula bloqueada en iOS)

## Out of Scope

Explícitamente excluido de este milestone. Documentado para evitar scope creep.

| Feature | Reason |
|---------|--------|
| Clave de producción de ArcGIS | Requiere gestión externa con Esri (solicitud, aprobación); no resoluble en el plazo de un día |
| Suite de tests automatizados para navegación | No bloqueante para la demo; se prioriza verificación manual en campo sobre cobertura automatizada esta vez |
| Rediseño visual del panel de navegación | Fuera de foco — la prioridad es que nada falle en vivo, no cambiar cómo se ve |
| Nuevas funcionalidades (búsqueda, favoritos, notificaciones) | Este milestone es exclusivamente estabilización de la navegación existente para la demo |

## Traceability

Which phases cover which requirements. Updated during roadmap creation.

| Requirement | Phase | Status |
|-------------|-------|--------|
| NAV-01 | Phase 1 | Complete |
| NAV-02 | Phase 1 | Complete |
| NAV-03 | Phase 1 | Complete |
| GPS-01 | Phase 1 | Complete |
| GPS-02 | Phase 1 | Complete |
| GPS-03 | Phase 1 | Complete |
| RUTA-01 | Phase 2 | Pending |
| RUTA-02 | Phase 2 | Pending |
| VALID-01 | Phase 3 | Pending |
| VALID-02 | Phase 3 | Pending |

**Coverage:**

- v1 requirements: 10 total
- Mapped to phases: 10 (Phase 1: 6, Phase 2: 2, Phase 3: 2)
- Unmapped: 0 ✓

---
*Requirements defined: 2026-08-25*
*Last updated: 2026-08-25 after roadmap creation*
