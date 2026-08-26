---
phase: 02-descubrimiento-y-detalle-mobile-first
plan: 01
subsystem: portada
tags: [mobile-first, hero, editorial, accessibility]
requires: [01-02]
provides: [portada-editorial-layout, touch-friendly-hero-controls, responsive-hero]
affects: [portada, shared-hero]
key-files:
  - frontend/src/portada/ui/Portada.jsx
  - frontend/src/portada/estilos/portada.css
  - frontend/src/compartido/estilos/hero-foto.css
---

# Summary: Portada mobile-first

## Accomplishments

- Reorganicé la portada en bloques editoriales con jerarquía explícita para
  introducción, cifras, recorridos, testimonios y aliados.
- Convertí los indicadores del hero en targets táctiles de 44 px sin cambiar
  la navegación ni el estado de la vista.
- Añadí comportamiento responsive para el hero fotográfico, crédito y título,
  además de soporte de movimiento reducido.

## Verification

- `git diff --check`: passed.
- Archivos protegidos de mapa: no tocados.
- Build y humo: pendientes de instalación de dependencias del worktree.

## Commit

`8fdbb64 feat-02-01-portada-mobile-first`
