---
status: testing
phase: 01-estabilidad-de-c-mara-y-gps
source: [01-VERIFICATION.md]
started: 2026-08-25T21:05:00-05:00
updated: 2026-08-25T21:05:00-05:00
---

## Current Test

number: 1
name: A pie — estabilidad de cámara (NAV-01)
expected: |
  La flecha/cámara gira suavemente, sin saltos, y no se congela salvo cuando el usuario está realmente detenido.
awaiting: user response

## Tests

### 1. A pie: caminar al menos 100 metros incluyendo un giro de esquina (cambio de dirección mayor a 45 grados)
expected: La flecha/cámara gira suavemente, sin saltos, y no se congela salvo cuando el usuario está realmente detenido.
result: [pending]

### 2. En vehículo (o simulando velocidad con throttle de posición): recorrer una vía a mayor velocidad
expected: La cámara no oscila erráticamente entre lecturas de GPS ni queda visiblemente atrás de la posición real (lag mayor a 1-2 segundos).
result: [pending]

### 3. Seguimiento manual: arrastrar el mapa durante la navegación, confirmar que aparece el botón de recentrar, y que al tocarlo la cámara vuelve al modo seguimiento sin saltos extraños
expected: El seguimiento se detiene al arrastrar y se reanuda sin pelear el gesto del usuario al tocar recentrar.
result: [pending]

### 4. Permiso denegado (GPS-01): denegar explícitamente el permiso de ubicación al abrir el modal de navegación
expected: Aparece un mensaje en español explicando la situación (no un error crudo del navegador) y una acción visible para continuar (elegir punto en el mapa).
result: [pending]

### 5. Señal débil/indoor (GPS-02): con la navegación en marcha, entrar a un espacio cerrado o simular precisión degradada (posicion.precision > 30m)
expected: La flecha de navegación NO gira erráticamente mientras la precisión es mala — se mantiene en su última orientación conocida, y la cámara tampoco "tiembla" paneando hacia cada lectura ruidosa (fix WR-01 aplicado).
result: [pending]

### 6. Pérdida de señal en marcha (GPS-03): con la navegación en marcha, activar modo avión o alejarse de cualquier señal de GPS por al menos 20 segundos, luego restaurar la señal
expected: Aparece un banner claro y distinto del de permiso denegado, el mapa no queda en blanco ni se resetea el progreso, sigue mostrando la última posición conocida; al restaurar la señal el banner desaparece y la navegación continúa con normalidad.
result: [pending]

## Summary

total: 6
passed: 0
issues: 0
pending: 6
skipped: 0
blocked: 0

## Gaps
