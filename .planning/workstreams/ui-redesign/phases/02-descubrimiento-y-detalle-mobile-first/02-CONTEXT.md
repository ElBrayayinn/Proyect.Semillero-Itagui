---
phase: 02-descubrimiento-y-detalle-mobile-first
status: discussed
---

# Contexto de la fase 2

## Objetivo

Hacer que el primer viewport móvil explique qué ofrece Turismo Itagüí, permita
encontrar un sitio con poca fricción y ayude a decidir la visita desde la ficha.

## Decisiones

- D-21: la portada prioriza una propuesta, una imagen y dos acciones: explorar y
  planear; las franjas secundarias se leen como apoyo, no como competencia.
- D-22: el explorador mantiene búsqueda, categorías y filtros en el mismo flujo;
  los filtros deben ser compartibles por URL y no perder contexto.
- D-23: las tarjetas de sitio usan imagen, categoría, nombre, comuna y estado
  como mínimo; el mapa es una acción secundaria visible y táctil.
- D-24: la ficha presenta primero confianza y decisión: imagen, ubicación,
  horario, estado de apertura y CTA «Ir al sitio»; la información larga baja.
- D-25: se reutilizan los 16 assets existentes mediante `ImageSlot`; no se
  introducen imágenes remotas, fuentes externas ni una nueva librería.
- D-26: los estados vacío, cargando, error, un resultado y muchos resultados
  conservan la misma jerarquía y salida accionable.

## Alcance protegido

No se modifican motores, estado ni lógica de mapas. En particular quedan fuera
`frontend/src/compartido/ui/Mapa.jsx`, `frontend/src/sitios/ui/MapaSitios.jsx`,
los archivos de navegación viva y `backend/src/modules/rutas/*`.

## Verificación

- Revisar 320, 375, 768 y 1280 px sin overflow.
- Confirmar alt/fallback de imagen y carga lazy/eager según contexto.
- Confirmar que las acciones primarias son distinguibles con teclado y sin color
  como única señal.
