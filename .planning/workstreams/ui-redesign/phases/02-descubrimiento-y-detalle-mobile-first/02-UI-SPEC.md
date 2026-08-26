---
phase: 02-descubrimiento-y-detalle-mobile-first
status: approved
---

# UI-SPEC — Descubrimiento y detalle

## Composición

- Mobile: una columna, gutter de 16 px, bloques con separación de 32–48 px.
- Tablet: dos columnas solo cuando el contenido conserva lectura; no se fuerzan
  mosaicos pequeños.
- Desktop: el mosaico puede crecer a cuatro columnas y la ficha usa contenido
  más aside sticky.
- Cada viewport tiene una acción principal visible sin depender de hover.

## Portada

- Hero de 400–560 px en mobile, con velo legible y título de máximo 3 líneas.
- Primer bloque: título editorial, párrafo corto y cifras compactas.
- Los mosaicos, pasos, testimonios y agenda bajan en orden de decisión.
- CTA final a ancho completo en mobile.

## Explorador

- Encabezado corto, accesos de categoría en dos columnas, buscador de 56 px y
  chips desplazables/envolventes.
- Resultado con tarjeta fotográfica y metadatos escaneables; «Ver en mapa» es
  una acción secundaria de 44 px.
- Loading, vacío y sin coincidencias conservan una acción de salida.

## Ficha

- Hero fotográfico con etiquetas legibles, crédito y fallback consistente.
- Subnav horizontal desplazable en móvil.
- Contenido y aside se apilan; CTA de ubicación permanece de ancho completo.
- Galería: foto principal dominante, celdas secundarias y contador accesible.

## Imágenes y accesibilidad

- Fotos existentes, `alt` del backend o placeholder descriptivo.
- `eager` solo para el hero; el resto lazy y decodificación asíncrona.
- Contraste mínimo AA, foco visible, no usar tamaño ni color como única señal.
