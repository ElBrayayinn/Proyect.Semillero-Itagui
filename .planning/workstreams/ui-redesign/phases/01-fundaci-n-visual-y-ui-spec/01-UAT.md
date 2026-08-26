---
status: testing
phase: 01-fundaci-n-visual-y-ui-spec
source: [01-01-SUMMARY.md, 01-02-SUMMARY.md]
started: 2026-08-25
updated: 2026-08-25
---

## Current Test

number: 1
name: Jerarquía visual y superficies
expected: |
  En una vista pública, el fondo se percibe claro y verdoso, las superficies
  blancas se separan con bordes/sombras suaves y los títulos, textos de apoyo
  y acciones tienen una jerarquía clara sin depender de General Sans.
awaiting: user response

## Tests

### 1. Jerarquía visual y superficies
expected: En una vista pública, el fondo claro, las superficies, los bordes suaves y la jerarquía tipográfica se perciben consistentes y presentables.
result: pending

### 2. Foco y targets táctiles
expected: Al navegar con Tab aparece un foco azul visible; botones, filtros, iconos y enlaces principales tienen un área cómoda de al menos 44 px.
result: pending

### 3. Movimiento reducido
expected: Con `prefers-reduced-motion: reduce` activado, las animaciones de carga, skeletons, hover y scroll no generan movimiento innecesario.
result: pending

### 4. CTA responsive
expected: El Banner CTA conserva una acción principal evidente; en mobile el botón ocupa el ancho disponible sin desbordar la tarjeta.
result: pending

### 5. Estado de carga
expected: La pantalla de carga anuncia que el contenido está cargando, muestra spinner/barra y skeletons proporcionados sin estilos rotos en 320 px.
result: pending

### 6. Estado de error
expected: Un error de página anuncia el problema, mantiene una acción clara para reintentar o volver y conserva contraste suficiente entre icono, texto y superficie.
result: pending

### 7. Header mobile
expected: En un viewport mobile el menú se abre y cierra sin desplazar el body, los enlaces son cómodos de tocar, el CTA “Planea tu visita” queda visible y se respeta el espacio inferior seguro del dispositivo.
result: pending

## Summary

total: 7
passed: 0
issues: 0
pending: 7
skipped: 0
blocked: 0

## Gaps

<!-- No hay gaps hasta recibir resultados de los checkpoints manuales. -->
