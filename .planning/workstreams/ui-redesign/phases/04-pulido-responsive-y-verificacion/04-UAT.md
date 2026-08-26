---
phase: 04-pulido-responsive-y-verificacion
status: human_needed
created: 2026-08-25
---

# UAT — responsive UI/UX

La comprobación de red y compilación está automatizada; estos checkpoints
requieren abrir el frontend y cambiar el viewport.

## Checkpoints

- [ ] Portada: hero, dashes, cifras, testimonios y CTA sin overflow a 320 px.
- [ ] Explorador: filtros, búsqueda, mosaico y acciones usables con pulgar a
      375 px.
- [ ] Ficha de sitio: galería, subnavegación y CTA mantienen jerarquía a 375 px.
- [ ] Planeador: pasos, opciones y resumen se pueden recorrer sin compresión a
      375/768 px.
- [ ] Mapa de sitios: panel, lista, leyenda y mapa siguen legibles a 375/768 px.
- [ ] Navegación viva: dock, safe-area y mapa expandido no cubren acciones en
      viewport corto.
- [ ] Agenda, recorridos, conoce y alojamiento no generan scroll horizontal a
      320/375 px.

## Cómo revisar

1. Abrir `http://localhost:5173`.
2. Probar los checkpoints anteriores en 320, 375, 768 y 1280 px.
3. Confirmar que los controles principales se pueden activar sin precisión de
   puntero y que no aparece overflow horizontal.

El servidor de desarrollo y la API quedan activos para esta revisión.
