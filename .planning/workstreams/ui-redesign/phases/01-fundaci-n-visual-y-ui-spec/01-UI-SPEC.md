---
phase: 1
slug: fundaci-n-visual-y-ui-spec
status: approved
shadcn_initialized: false
preset: none
created: 2026-08-25
---

# Phase 1 — UI Design Contract

> Contrato visual y de interacción para la fundación del frontend. Verificado inline por el orquestador GSD con los seis criterios del UI checker; no introduce cambios al motor del mapa.

---

## Design System

| Property | Value |
|----------|-------|
| Tool | none |
| Preset | not applicable |
| Component library | none — React/CSS existentes |
| Icon library | `frontend/src/compartido/ui/Icon.jsx` — set SVG propio |
| Font | `ui-sans-serif`, `system-ui`, `-apple-system`, `BlinkMacSystemFont`, `Segoe UI`, sans-serif |

Principio: la interfaz debe sentirse territorial y cálida por sus imágenes, copy y jerarquía; la base UI debe ser sobria, legible y suficientemente neutra para no competir con el mapa ni con el paisaje.

### Componentes base y variantes

| Component | Variants / states | Contract |
|-----------|------------------|----------|
| Button | primary, secondary, ghost, danger, loading, disabled, focus | Altura mínima 44 px; verbo claro; el primary es único por contexto; loading conserva ancho y nombre accesible. |
| Input / search | default, focus, invalid, disabled, loading | Label visible o nombre accesible; foco con ring; error junto al campo y no solo en color. |
| Chip / badge | quiet, category, active, info, warning | Active se reconoce por texto/icono y contraste; no convertir cada filtro en una tarjeta elevada. |
| Card / list item | default, hover, pressed, skeleton, missing-image | Usa superficie/borde para agrupar; imagen con ratio estable; títulos largos envuelven sin romper el grid. |
| Status / empty | loading, empty, partial, error, approximate, success | Mensaje corto + próximo paso; mantiene espacio de layout cuando es posible; no bloquea mapa innecesariamente. |
| Focus / motion | keyboard focus, reduced-motion | `:focus-visible` consistente; transiciones decorativas se desactivan con `prefers-reduced-motion`. |

---

## Spacing Scale

Declared values (must be multiples of 4):

| Token | Value | Usage |
|-------|-------|-------|
| xs | 4px | Icon gaps, hairline alignment |
| sm | 8px | Compact element spacing |
| md | 12px | Label/control and metadata gaps |
| lg | 16px | Default element spacing |
| xl | 24px | Card and section inner spacing |
| 2xl | 32px | Layout gaps and grouped blocks |
| 3xl | 48px | Major section breaks |
| 4xl | 64px | Page-level spacing on desktop |

Exceptions: 1px borders/dividers, 999px pill radius, and safe-area padding from the environment. Mobile page gutters start at 16px and may grow to 20px; desktop shell gutters may grow to 40px.

---

## Typography

| Role | Size | Weight | Line Height |
|------|------|--------|-------------|
| Body | 16px | 400 | 1.5 |
| Label | 14px | 600 | 1.35 |
| Heading | 32px mobile / clamp(40px, 5.6vw, 64px) desktop | 700 | 1.05 |
| Display | 48px mobile / clamp(56px, 6.2vw, 84px) desktop | 700 | 0.98 |

Rules:

- Body copy remains at least 16px for public content; metadata may use 14px when contrast and context remain clear.
- Headings use a negative tracking only at display sizes; normal reading text does not use tight tracking.
- Text uses `text-wrap: balance` for headings where supported and `text-wrap: pretty` for long descriptions; content must still wrap normally when those properties are unsupported.
- The existing `General Sans` token is replaced by the system stack unless a local font asset is explicitly approved later.

---

## Color

| Role | Value | Usage |
|------|-------|-------|
| Dominant (60%) | `#F7FAF8` | Page background and quiet regions |
| Secondary (30%) | `#FFFFFF` | Cards, panels, header and readable surfaces |
| Accent (10%) | `#0B6B3A` | Primary CTA, active navigation, confirmed state only |
| Information | `#075B9A` | Links, map affordances and informative status; not every interactive element |
| Ink | `#16211B` | Headings, body text and high-priority labels |
| Muted ink | `#4B5C55` | Supporting text, metadata and descriptions |
| Border | `#D6E2DA` | Dividers, field borders and low-elevation grouping |
| Warning | `#9A5B00` on `#FFF4D6` | Warnings and degraded/approximate states with icon/text |
| Destructive | `#B42318` on `#FDECEA` | Destructive actions and error messages only |

Accent reserved for: primary CTA, current navigation item, active filter, success/confirmed state. Category colors may decorate a badge or legend, but cannot be the only carrier of meaning and cannot override readable text contrast.

Contrast contract: normal text and controls use a darkened action color rather than the existing bright `#009F47`/`#0078DC` when white text is required. Focus rings are at least 2px and visibly distinct from the adjacent border.

---

## Copywriting Contract

| Element | Copy |
|---------|------|
| Primary CTA | `Explorar sitios` or a context-specific verb + noun such as `Planear mi visita` |
| Empty state heading | `No encontramos sitios` |
| Empty state body | `Prueba otra categoría o limpia los filtros para ver más opciones.` |
| Loading state | `Cargando información…` — preserve the section shape where practical |
| Error state | `No pudimos cargar esta información. Intenta de nuevo.` + `Reintentar` |
| Approximate route state | `Ruta aproximada` + short explanation that the line is an estimate |
| Destructive confirmation | `Eliminar` — `¿Quieres eliminar este elemento? Esta acción no se puede deshacer.` |

Copy rules: use sentence case, one clear next step, no raw browser/API errors, and no explanatory text inside an icon-only control. Map/GPS copy remains driven by existing state; this contract only standardizes its visual treatment and human-readable presentation.

---

## UI Considerations

Applicable state considerations resolved: **41 covered** — 34 explicit, 7 visual backstop.

| Category | Element(s) | Status | Resolution / Reason |
|----------|------------|--------|---------------------|
| empty | design system, search, content card, status banner | ✅ covered | Empty collections use the documented empty copy, a clear next step and stable spacing; absent images use a neutral fallback. |
| loading | design system, primary action, search, content card, status banner, map shell | ✅ covered | Loading preserves the surrounding layout where possible, disables duplicate submission, exposes `aria-busy`/status text and never hides the map engine behind an opaque decorative layer. |
| error | design system, primary action, search, content card, status banner, map shell | ✅ covered | Errors pair a human-readable problem with retry/recovery; raw exceptions are not rendered and the user can still access unaffected content. |
| populated | design system, search, content card, status banner | ✅ covered | The default state has one clear primary action, consistent metadata rhythm and no redundant elevation for every block. |
| partial | design system, search, content card, status banner | ✅ covered | Missing optional fields collapse gracefully; available content remains usable and missing media/metadata gets an explicit neutral fallback. |
| overflow | design system, primary action, search, content card, status banner, detail content | ✅ covered | Text wraps by default; chips scroll horizontally only as a labeled control group; actions wrap or stack; no horizontal page overflow. |
| zero-one-many | design system, search, content card, status banner | ✅ covered | Spacing and copy remain grammatical for zero, one and many results; singular/plural is handled by the consuming view, not encoded in visual components. |
| long-text | design system, primary action, search, content card, status banner, map shell, detail content | 🧪 backstop | Visual QA must include long site names, descriptions, labels and map status messages at 320/375 px; components must wrap without clipped controls or broken layout. |

---

## Registry Safety

| Registry | Blocks Used | Safety Gate |
|----------|-------------|-------------|
| Existing project CSS/React | `tokens.css`, `base.css`, `primitivas.css`, `Icon.jsx` | No new registry or dependency; changes stay within existing frontend patterns. |
| Protected map modules | None in Phase 1 | Any need to edit map engine/state/GPS/routing is a scope violation and must stop for review. |

---

## Map Protection Contract

This phase and all downstream UI phases may change shared tokens and visual shells only when that does not require edits to map behavior. The following remain protected:

- `frontend/src/compartido/ui/Mapa.jsx`
- `frontend/src/planeacion/ui/MapaNavegacionVivo.jsx`
- `frontend/src/planeacion/datos/NavegacionContexto.jsx`
- `frontend/src/planeacion/datos/navegacion-viva.js`
- `frontend/src/sitios/ui/MapaSitios.jsx`
- `backend/src/modules/rutas/*`

---

## Checker Sign-Off

- [x] Dimension 1 Copywriting: PASS — CTA, empty, loading, error and destructive copy have clear next steps.
- [x] Dimension 2 Visuals: PASS — the system reduces flat repetition and reserves imagery for later surface-specific art direction.
- [x] Dimension 3 Color: PASS — action colors are contrast-aware and semantic meaning is not color-only.
- [x] Dimension 4 Typography: PASS — system stack, readable body size and responsive heading scale are explicit.
- [x] Dimension 5 Spacing: PASS — declared scale uses 4px increments with documented exceptions.
- [x] Dimension 6 Registry Safety: PASS — no new dependency or registry; existing icon/component patterns are reused.

**Approval:** approved 2026-08-25
