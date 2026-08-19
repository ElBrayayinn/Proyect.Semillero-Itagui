# Turismo Itagüí — frontend

Implementación en **React + Vite con CSS propio** (sin Tailwind ni librerías de
UI) del diseño `Turismo Itagui.dc.html` del proyecto de Claude Design
[`d819fcef`](https://claude.ai/design/p/d819fcef-09fb-4844-89df-ead2daa073b5).

## Arrancar

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # dist/
npm run preview
npm run humo     # renderiza las 45 rutas en servidor y avisa si alguna revienta
npm run assets   # lista qué fotografías faltan en public/assets/
```

## Cómo está organizado

La estructura **grita el negocio, no la tecnología**: el primer nivel de `src/`
son los dominios del portal turístico, no carpetas de `components`, `pages` o
`hooks`. Cada dominio se parte siempre igual:

- `ui/` — los `.jsx`
- `estilos/` — los `.css`
- `datos/` — el contenido de ese dominio

```
src/
  main.jsx              Punto de entrada: monta App y carga los CSS globales
  app/                  App.jsx — el mapa de rutas completo, agrupado por dominio

  compartido/           Lo que usan tres o más dominios
    ui/                 Icon, ImageSlot, HeroFoto, Plano, Estrellas, BannerCta, DesplazarArriba
    estilos/            tokens, base, primitivas, marca, desplegables, tarjeta-foto, estado-pagina…

  navegacion/           Header, Footer, layouts, menú completo, mapa del sitio
  portada/              Vista 01
  sitios/               Explorador, ficha, mapa municipal, mosaico
  recorridos/           Listado, detalle y las dos tarjetas de recorrido
  agenda/               Calendario, detalle de evento, tarjeta de evento
  ciudad/               Conoce Itagüí, galería
  planeacion/           Planea tu visita, mi recorrido
  alojamiento/          Dónde dormir y comer
  busqueda/             Buscador global
  tramites/             Registrar sitio, contacto, confirmación
  estados/              Carga, 404
  sistema-diseno/       Fichas de componente y el índice /pantallas
  administracion/       Panel administrativo (vistas 24-37)
```

**Reglas de import.** Dentro de un dominio, ruta relativa
(`../estilos/portada.css`). Entre dominios, alias `@` (`@/sitios/datos/sitios.js`)
— así basta con leer un import para saber a qué parte del negocio toca. El alias
está declarado en `vite.config.js` y en `jsconfig.json` para el editor.

**Dónde va cada CSS.** Los tres archivos globales (`tokens`, `base`,
`primitivas`) los carga `main.jsx`. Todo lo demás lo importa el `.jsx` que lo
usa, y si una hoja la necesitan dos dominios sube a `compartido/estilos/`
(`marca.css`, `desplegables.css`, `tarjeta-foto.css`, `estado-pagina.css`,
`plano.css`). Ningún dominio importa el CSS privado de otro.

## Mapa de vistas

`/pantallas` lista las 37 vistas del diseño con su ruta y su grado de fidelidad.

| Diseño | Ruta | Estado |
|---|---|---|
| Header | `/componentes/header` | fiel |
| 01 Portada | `/` | fiel |
| 02 Sitios | `/sitios` | fiel |
| 03 Ficha | `/sitios/:slug` | fiel |
| 04 Mapa | `/mapa` | fiel |
| 05 Recorridos | `/recorridos` | fiel |
| 06 Recorrido | `/recorridos/:slug` | fiel |
| 07 Agenda | `/agenda` | fiel |
| 08 Evento | `/agenda/:slug` | fiel |
| 09 Conoce | `/conoce` | fiel |
| 10 Planea | `/planea` | fiel |
| 11 Dormir y comer | `/dormir-y-comer` | fiel |
| 12 Registrar | `/registrar` | parcial |
| 13-23 | `/buscar`, `/contacto`, `/galeria`, `/mapa-del-sitio`, `/menu`, `/componentes/buscador`, `/componentes/subnav`, `/carga`, `*`, `/confirmacion`, `/mi-recorrido` | reconstruidas |
| 24-37 | `/admin/*` | reconstruidas |
| — | `/admin/anuncios` | añadida (no está en el diseño) |

**Acceso al panel:** menú *Contacto → Panel administrativo* en el header, en el
menú móvil y en el pie de página. Ruta directa: `/admin/acceso`.

**Por qué hay vistas reconstruidas:** el MCP de Claude Design corta la lectura de
cualquier archivo en 256 KiB y `Turismo Itagui.dc.html` pesa más. Se pudo leer
hasta la mitad de la vista 12; de ahí en adelante la composición se derivó del
mismo sistema de diseño, de los desplegables del header y de
`AdminSidebar.dc.html` (que sí se leyó completo). Si consigues el archivo entero,
esas vistas son las que hay que revisar.

## Fotografías

Los 16 PNG de `assets/` tampoco caben en el límite del MCP (se probaron uno a uno;
todos superan los 256 KiB). `<ImageSlot>` replica el comportamiento de
`<image-slot>` del diseño: intenta cargar `/assets/<archivo>` y, si no está,
dibuja un marcador degradado con el pie de foto.

Deja los PNG en `public/assets/` con su nombre original y aparecen solos, sin
tocar código. `npm run assets` lista cuáles ya están y cuáles faltan. Instrucciones
completas en `public/assets/LEEME.md`.

## Notas de implementación

- **Header.** Estado A transparente sobre fotografía, estado B blanco con sombra
  tras 40 px de scroll, transición de 260 ms. Solo entra en estado A en las rutas
  que arrancan con hero (`/`, fichas, recorridos, eventos, `/conoce`); en el
  resto nace sólido.
- **Pie de página.** El `.dc.html` no tiene footer — las vistas terminan en su
  bloque de llamada a la acción. El de `navegacion/ui/Footer.jsx` es un añadido,
  escrito con los mismos tokens.
- **Barra flotante de vistas.** La del diseño era el navegador del canvas, no
  parte del producto. Se sustituyó por la página `/pantallas`.
- **Mapas.** `Plano` reproduce el plano dibujado con divs del diseño (vías
  blancas rotadas, manzanas y pines). Es sustituible por Leaflet o MapLibre
  conservando marco y controles.
- **Responsive.** El diseño es de ancho fijo (1360 px). Los titulares usan
  `clamp()` y las rejillas colapsan a dos y una columna; los valores de
  escritorio son exactamente los del original.
