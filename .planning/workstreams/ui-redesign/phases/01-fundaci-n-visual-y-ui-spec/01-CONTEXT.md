# Phase 1: Fundación visual y UI-SPEC - Context

**Gathered:** 2026-08-25
**Status:** Ready for planning

<domain>
## Phase Boundary

Esta fase define y construye la base visual reutilizable del frontend: tipografía, tokens de color/espaciado/elevación, variantes de componentes y reglas de accesibilidad que las fases de pantallas usarán después. No rediseña todavía cada ruta de producto ni modifica el motor, estado, datos, GPS, cámara o routing de mapas.

</domain>

<decisions>
## Implementation Decisions

### Dirección visual y jerarquía
- **D-01:** La dirección será mobile-first, editorial y territorial: superficies claras, imagen protagonista cuando aporte contexto, verde como acción primaria y azul para información/mapa; se reduce la repetición de tarjetas blancas con la misma sombra.
- **D-02:** Cada contexto debe tener una acción primaria reconocible; la información secundaria se agrupa en metadatos, chips o secciones compactas en vez de competir con el CTA.
- **D-03:** La profundidad se expresará preferentemente con bordes suaves, contraste de superficies y una sombra corta; los radios serán consistentes y moderados, no una colección de tarjetas excesivamente redondeadas.

### Tipografía, tokens y componentes
- **D-04:** Se usará una pila de sistema (`ui-sans-serif`, `system-ui`, `-apple-system`, `BlinkMacSystemFont`, `Segoe UI`, sans-serif) sin dependencia de fuente remota; se elimina la dependencia implícita de una `General Sans` no cargada.
- **D-05:** Los tokens globales serán la fuente de verdad para color, espacio, radio, borde, sombra, foco y motion. Los componentes compartidos expondrán variantes explícitas para primary, secondary, ghost, danger, loading, disabled y focus.
- **D-06:** No se introduce shadcn, otra librería de componentes ni un nuevo sistema de styling en esta fase; se extiende la infraestructura CSS/React existente para minimizar riesgo y mantener el alcance visual.
- **D-07:** Se puede reducir el uso de estilos inline en los componentes tocados, pero no se exige una migración mecánica de todo el repositorio si no aporta valor a la base visual.

### Accesibilidad y móvil
- **D-08:** El tamaño táctil objetivo será de al menos 44 px en acciones principales; se respetarán safe areas, foco visible y navegación por teclado sin ocultar controles detrás de gestos.
- **D-09:** Los colores de texto/acción se elegirán para contraste de lectura normal; estados no dependerán solo de color y se usará `prefers-reduced-motion` como guardia transversal.
- **D-10:** Los tokens y componentes deben poder renderizarse desde 320 px sin overflow; las decisiones de escritorio amplían el layout, no cambian la semántica ni el orden de prioridad móvil.

### the agent's Discretion
- Elegir nombres exactos de variables CSS y la forma concreta de organizar los archivos compartidos, siempre que los tokens sean descubribles y no dupliquen valores.
- Ajustar los valores finales de color dentro de la paleta aprobada si una medición de contraste o el color real de categoría lo exige.
- Definir la API mínima de componentes compartidos según los patrones que ya existan en el código; no crear abstracciones que solo se usen una vez.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Scope and requirements
- `.planning/workstreams/ui-redesign/ROADMAP.md` — límites, dependencias, criterios de éxito y archivos protegidos del milestone.
- `.planning/workstreams/ui-redesign/REQUIREMENTS.md` — requisitos VIS y A11Y cubiertos por esta fase.

### Existing codebase
- `.planning/codebase/ARCHITECTURE.md` — organización del frontend, puntos de integración y límites de módulos.
- `.planning/codebase/CONVENTIONS.md` — convenciones de React, CSS, nombres y composición existentes.
- `.planning/codebase/STRUCTURE.md` — rutas, componentes compartidos, estilos y assets relevantes.
- `frontend/src/estilos.css` — tokens y reglas globales actuales que deben evolucionar sin duplicación.
- `frontend/src/App.jsx` — composición de rutas y shell actual.
- `frontend/public/assets/` — assets existentes que las fases posteriores deben reutilizar con intención.

No hay una especificación externa: las decisiones quedan capturadas en este contexto y en el UI-SPEC de la fase.

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `frontend/src/estilos.css`: contiene variables globales, resets, responsive rules y clases de botones/tarjetas que pueden convertirse en tokens y variantes coherentes.
- Componentes compartidos de `frontend/src/compartido/ui/`: son el lugar preferido para primitives visuales que sirvan a varias rutas.
- `frontend/public/assets/`: contiene ilustraciones horizontales y verticales con variantes por escenario; la dirección de imagen se detallará en Phase 2.

### Established Patterns
- El frontend está construido con React y CSS existente; la fase debe respetar el stack, composición de rutas y estilos por módulos.
- Hay una base de variables de marca verde/azul, pero algunos valores y tamaños actuales requieren revisión de contraste y escala.
- Los mapas tienen lógica delicada y se consumen desde varias vistas; solo se documentan aquí las capas externas que pueden cambiar.

### Integration Points
- Tokens y primitives se consumen desde home, explorador, detalle, planeación, agenda, recorridos y shells de mapa.
- Las capas de mapa deben quedar desacopladas de `Mapa.jsx`, `MapaNavegacionVivo.jsx`, `MapaSitios.jsx`, `NavegacionContexto.jsx` y `navegacion-viva.js`.

</code_context>

<specifics>
## Specific Ideas

- La prioridad es que el frontend deje de sentirse “plano” sin convertirlo en una interfaz recargada.
- El producto debe sentirse propio de turismo de Itagüí: paisaje, territorio y rutas deben tener protagonismo, pero la UI debe seguir siendo rápida y clara en celular.
- El diseño se debe validar primero en móvil y luego ampliarse a escritorio.
- La mejora visual debe convivir con el mapa real que ya implementó GSD; no se debe reabrir la lógica que Claude está estabilizando.

</specifics>

<deferred>
## Deferred Ideas

- Dirección editorial completa, nuevas fotografías, ilustraciones adicionales y generación de assets: Phase 2 o futuro.
- Rediseño de hojas/paneles específicos de mapa y navegación: Phase 3.
- Regresión visual automatizada con snapshots físicos: Phase 4/FUT-04.
- Favoritos, recomendaciones, login y nuevas funcionalidades de producto: fuera del milestone.

</deferred>

---

*Phase: 1-Fundación visual y UI-SPEC*
*Context gathered: 2026-08-25*
