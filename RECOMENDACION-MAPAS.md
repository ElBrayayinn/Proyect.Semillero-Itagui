# Mapas y ArcGIS: qué falta y qué recomiendo

Documento de decisión. Responde a la pregunta de qué conviene hacer para usar
ArcGIS Routes cuando alguien inicia un recorrido o quiere ir a un sitio.

---

## Resumen en tres líneas

Casi todo está hecho, y está bien hecho. **Lo único que falta es el
renderizador del mapa**: hoy el portal dibuja un plano decorativo con `<div>`
rotados. Recomiendo **Leaflet** con las teselas de ArcGIS, y **no** el SDK de
ArcGIS. La capa del IGAC que hay configurada no existe: devuelve 404.

---

## Lo que ya existe

Conviene decirlo claro porque cambia el tamaño del trabajo: el proxy de ArcGIS
ya está construido y es de buena calidad.

| Pieza | Estado | Dónde |
|---|---|---|
| Proxy de ArcGIS con la clave solo en el servidor | Hecho | `backend/src/modules/rutas/rutas.arcgis.js` |
| Cálculo de ruta a un sitio | Hecho | `POST /api/rutas/calcular` |
| Recálculo al desviarse | Hecho | `POST /api/rutas/recalcular` |
| Ruta de un recorrido completo | Hecho | `POST /api/rutas/recorrido/:id` |
| Optimización del orden de paradas | Hecho | `POST /api/rutas/optimizar` |
| Matriz de tiempos entre sitios | Hecho | `GET /api/rutas/matriz` |
| Caché de rutas y límite de 30/hora por sesión | Hecho | `rutas.service.js`, `limites.js` |
| Degradación a línea recta sin clave | Hecho | `aproximar()` en `rutas.service.js` |
| Seguimiento por GPS y detección de desvío | Hecho | `frontend/src/planeacion/datos/NavegacionContexto.jsx` |
| Indicaciones paso a paso en texto | Hecho | `PanelNavegacion.jsx` |
| Coordenadas de cada ficha | Hecho | Editor de sitios |
| Encuadre, zoom y atribución configurables | Hecho | Configuración del panel |
| Capa base | **Rota**: la URL del IGAC devuelve 404 | Configuración del panel |
| **Dibujar todo eso sobre un mapa** | **Falta** | `compartido/ui/Plano.jsx` |

El backend ya normaliza la respuesta de ArcGIS a una forma neutra:

```js
{
  geometria: [[lng, lat], …],   // WGS 84, lista para pintar
  distanciaMetros, duracionSegundos,
  indicaciones: [{ texto, distancia, duracionSegundos, maniobra }],
  orden: [...]                   // secuencia optimizada de paradas
}
```

**Esto es lo que hace que la decisión sea fácil.** Como la geometría sale en un
array de coordenadas y no en un objeto propietario de ArcGIS, cualquier
librería de mapas puede pintarla. No hay atadura.

## Lo que falta exactamente

`Plano.jsx` lo confesaba en su propio comentario:

> *No es un mapa real — sustituible por Leaflet o MapLibre conservando este
> marco y sus controles.*

Son `<div>` rotados que simulan calles. `MapaSitios.jsx` sí proyecta las
coordenadas reales sobre él, así que los pines guardan sus posiciones
relativas… sobre calles inventadas. Y los botones de zoom no hacen nada.

Faltan tres cosas, todas del lado del navegador:

1. Teselas reales de fondo.
2. Pines colocados por latitud y longitud de verdad.
3. La polilínea de `geometria` dibujada encima.

---

## La capa base: ArcGIS, no el IGAC

**La URL del IGAC que hay configurada no funciona.** Comprobado contra el
servicio real:

```
mapas.igac.gov.co                                 → 200  (el servidor existe)
…/mapabase/mapabase_web/MapServer                 → 404  (el servicio no existe)
```

No existe la carpeta `mapabase`. Recorriendo las 25 carpetas publicadas del
servidor no aparece **ningún mapa base general de teselas**: lo que el IGAC
sirve ahí es cartografía temática —suelos, catastro, curvas de nivel,
cartografía por municipio—, no una capa de fondo. La URL quedó obsoleta o nunca
fue correcta.

La decisión, tomada con la Alcaldía, es **usar ArcGIS también para el mapa
base**, no sólo para las rutas. Además de ser lo que pide la Alcaldía, es lo
correcto técnicamente por una razón concreta: ArcGIS calcula el trayecto sobre
*su* red vial. Con un fondo de otro proveedor, la línea de la ruta puede cruzar
una manzana o seguir una calle que el fondo dibuja en otro sitio. En un portal
que se mira caminando, eso manda a la gente por donde no es.

OpenStreetMap se conserva como `capaRespaldo`: si ArcGIS falla o se agotan los
créditos, el visitante sigue viendo un mapa con sus pines en lugar de un
rectángulo gris.

### Dos claves, no una

Los dos servicios de ArcGIS se piden desde sitios distintos, y eso obliga a
separarlos:

| Clave | Dónde vive | Restricciones |
|---|---|---|
| Rutas | Sólo en el servidor (`ARCGIS_API_KEY`) | Ninguna necesaria: nadie la ve |
| Mapas base | Viaja al navegador | Restringida al dominio del portal y **habilitada sólo para el servicio de mapas base** |

Las teselas las pide el navegador de cada visitante una por una; no hay forma de
que el servidor las intermedie sin duplicar el tráfico y romper la caché. Así
que esa clave **es pública por necesidad**, igual que en Google Maps o Mapbox, y
la protección es la restricción por dominio.

Lo que no puede pasar es usar la misma clave para las dos cosas: expondría la de
rutas, que es la que gasta los créditos caros.

## Recomendación: Leaflet

### Por qué no el SDK de ArcGIS (`@arcgis/core`)

Es la opción que parece natural —«uso ArcGIS, uso su SDK»— y es la que
descartaría:

- **Pesa más de 1 MB** comprimido. El portal entero pesa hoy 135 kB. Para un
  sitio público que se consulta desde el móvil en la calle, multiplicar por
  ocho el peso para dibujar unos pines y una línea no sale a cuenta.
- **No hace falta.** El SDK sirve para hablar con los servicios de ArcGIS desde
  el navegador; aquí quien habla con ArcGIS es el servidor, y con razón: así la
  clave nunca sale del backend. Traerlo al cliente invitaría justo a lo
  contrario.
- **Para pintar teselas y una línea no hace falta un SDK.** Leaflet consume
  las teselas de ArcGIS igual que las de cualquier otro proveedor.

### Por qué Leaflet

- **42 kB**, sin dependencias.
- **Sirve cualquier capa de teselas**, incluida la de ArcGIS y el respaldo de
  OpenStreetMap, sin adaptadores: toma la plantilla de URL tal cual está
  guardada en la configuración.
- Pintar la polilínea es una línea de código, con la salvedad de invertir el
  orden: ArcGIS entrega `[lng, lat]` y Leaflet espera `[lat, lng]`.
- Es lo que usan la mayoría de portales públicos, así que hay más gente capaz
  de mantenerlo.

**MapLibre GL** (~200 kB, WebGL) sería la elección si en el futuro quisieran
mapas vectoriales, rotación o inclinación. Para marcar sitios y dibujar un
trayecto es más motor del necesario, y añade problemas en equipos viejos sin
aceleración por hardware —que en un portal municipal no son un caso raro.

---

## Cómo lo haría

### Fase 1 — El componente de mapa

Sustituir `Plano.jsx` por un `Mapa.jsx` que reciba la capa base de la
configuración del panel, respete el centro y el zoom guardados, y muestre la
atribución del proveedor, **que es obligatoria por licencia** tanto en ArcGIS
como en OpenStreetMap. Aquí es donde entra la clave de mapas base restringida
por dominio. Como `Plano` ya recibe
hijos y `ControlesZoom`, las vistas que lo usan cambian poco.

Conviene cargarlo con `import()` diferido: quien entra a leer la agenda no
necesita descargar el mapa.

### Fase 2 — Los pines reales

`MapaSitios.jsx` y la sección «Cómo llegar» de la ficha pasan a colocar los
pines por coordenadas en vez de proyectarlas sobre el dibujo. Aquí desaparece
la función `proyectar()` y su encuadre calculado a mano.

Las fichas sin coordenadas no se podrían pintar, pero eso hoy no es problema:
**las 25 fichas publicadas tienen latitud y longitud**. El editor las pide y la
regla de calidad las exige con 12 puntos, así que el inventario ya está listo
para el mapa.

### Fase 3 — El trayecto

Dibujar `geometria` como polilínea en el panel de navegación, con el punto de
la persona y el destino. La detección de desvío ya funciona; lo que falta es
que se vea.

Aquí hay una decisión de producto: **cuando no hay clave de ArcGIS el servidor
devuelve una línea recta** y lo marca con `rutaAproximada: true`. El mapa
debería dibujar esa línea *punteada* y decir que es aproximada. Pintar una recta
sólida sobre las manzanas como si fuera una ruta sería engañoso.

### Fase 4 — Iniciar un recorrido

`POST /api/rutas/recorrido/:id` ya devuelve el trayecto entre paradas y
`optimizar` reordena la lista. Con el mapa puesto, lo que falta es la vista que
las une: el trazado completo, las paradas numeradas y el tramo actual resaltado.

---

## Lo que hay que resolver antes de producción

**Poner las dos claves.** La licencia de ArcGIS ya está contratada, pero
`ARCGIS_API_KEY` sigue vacía, así que hoy *todas* las rutas son líneas rectas
aproximadas. Hacen falta las dos claves descritas arriba: la de rutas en el
`.env` del servidor y la de mapas base —restringida al dominio— en la
configuración del portal.

**Vigilar los créditos.** Rutas y teselas se cobran por uso. El límite actual de
30 rutas por sesión y hora y la caché de trayectos ya contienen el gasto del
lado de las rutas; para las teselas, la caché del navegador hace la mayor parte
del trabajo. Conviene mirar el consumo el primer mes contra el plan contratado.

**Avisar cuando la ruta sea aproximada.** Al agotarse los créditos o caerse el
servicio, el servidor degrada a línea recta y lo marca con
`rutaAproximada: true`. Hoy eso no se ve: el mapa debería dibujar esa línea
punteada y decirlo.

**Privacidad de la ubicación.** El seguimiento usa el GPS del visitante. Hoy la
posición no sale del navegador salvo para pedir el recálculo, que es lo
correcto; conviene dejarlo escrito en la política de tratamiento de datos y
pedir el permiso explicando para qué es, no solo con el diálogo del navegador.

---

## Resumen de la decisión

| | |
|---|---|
| **Librería** | Leaflet (~42 kB), cargada de forma diferida |
| **Capa base** | ArcGIS, con OpenStreetMap de respaldo. La URL del IGAC está rota (404) y hay que sustituirla |
| **Rutas** | Se quedan en el backend, con ArcGIS tras el proxy actual |
| **SDK de ArcGIS** | No se usa: pesa más de 1 MB y no aporta nada aquí |
| **Trabajo** | Cuatro fases; la primera y la segunda ya dejan el mapa útil |
| **Bloqueante** | Ninguno: la licencia ya está. Falta generar las dos claves y sustituir la capa base |

La razón de fondo por la que esto es un trabajo acotado y no un rediseño: quien
construyó el backend dejó la respuesta de ArcGIS traducida a coordenadas
neutras en vez de pasar el objeto crudo. Eso permite elegir la librería ahora, y
cambiarla más adelante sin tocar el servidor.
