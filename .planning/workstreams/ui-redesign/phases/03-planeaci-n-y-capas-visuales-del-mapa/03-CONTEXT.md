---
phase: 03-planeaci-n-y-capas-visuales-del-mapa
status: discussed
---

# Contexto de la fase 3

## Objetivo

Hacer legibles la planeación, los recorridos y la navegación alrededor de los
mapas existentes, mejorando composición y estados sin tocar el engine.

## Decisiones

- D-31: el planificador se presenta como progresión: paso actual, respuestas,
  resultado y siguiente acción; el resumen acompaña sin duplicar el formulario.
- D-32: «Mi recorrido» prioriza orden, tiempo, foto, acciones de reordenar y
  resumen; en mobile el aside pasa debajo de la lista.
- D-33: los contenedores de mapa usan marco, borde, controles externos y hojas
  o paneles con jerarquía; no se modifica cámara, GPS, routing, fuentes ni
  estado.
- D-34: navegación viva es una dock accesible, compacta y ampliable; respeta
  safe areas, altura corta y reduced motion.
- D-35: errores de ruta, GPS, mapa base y degradación se muestran como avisos
  comprensibles, sin esconder el contenido esencial.

## Alcance protegido

No se editan `Mapa.jsx`, `MapaNavegacionVivo.jsx`, `NavegacionContexto.jsx`,
`navegacion-viva.js`, `MapaSitios.jsx` ni `backend/src/modules/rutas/*`.
