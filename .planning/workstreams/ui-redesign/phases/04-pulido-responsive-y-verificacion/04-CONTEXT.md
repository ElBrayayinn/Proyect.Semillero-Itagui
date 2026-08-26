---
phase: 04-pulido-responsive-y-verificacion
status: discussed
---

# Contexto de la fase 4

## Objetivo

Cerrar overflow, densidad y estados inconsistentes en las rutas públicas y
demostrar que la rama contiene solo cambios de UI/UX.

## Decisiones

- D-41: un stylesheet responsive compartido concentra guardas de 320/375/768/
  1280 px para no duplicar media queries contradictorias.
- D-42: tablas, calendarios, grids y boletines pueden desplazarse dentro de su
  región, nunca provocar overflow del documento completo.
- D-43: se mantiene CSS propio; no se agrega librería visual ni fuente remota.
- D-44: la verificación final incluye assets, humo, build, tests backend
  disponibles y diff protegido.
- D-45: los procesos locales se levantan en worktree aislado; el backend usa
  MySQL local y el frontend apunta a `http://localhost:4000`.

## Fuera de alcance

Nuevos features, cambios de API, lógica de mapas, cambios de proveedor de mapas,
offline, cuentas nuevas y cambios de esquema de base de datos.
