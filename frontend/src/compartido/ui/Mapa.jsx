import { useEffect, useRef } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MapContainer, TileLayer, Marker, Polyline, Popup, useMap, useMapEvents } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

import Icon from './Icon.jsx'
import '../estilos/plano.css'
import '../estilos/mapa.css'

/**
 * Mapa real, sustituto de `Plano.jsx` (que dibujaba calles y manzanas con
 * `<div>` rotados — ver RECOMENDACION-MAPAS.md). Usa Leaflet con las mismas
 * teselas y patrón que ya funciona en Turismo-Arcgis: 42 kB, sin SDK de ArcGIS
 * en el navegador, la clave de rutas nunca sale del servidor.
 *
 * Conserva las clases visuales de `plano.css` (`.plano__marca`,
 * `.plano__pin`, `.plano__zoom`…) para que el cambio sea funcional, no
 * estético: las vistas que ya usaban `<Plano>` y `<ControlesZoom>` cambian
 * poco.
 */
export default function Mapa({
  alto = 420,
  centro,
  zoom = 15,
  cartografia,
  children,
  className = '',
}) {
  const capaBase = cartografia?.capaBase || 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png'
  const atribucion =
    cartografia?.atribucion ||
    '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'

  if (!centro || !Number.isFinite(centro.lat) || !Number.isFinite(centro.lng)) return null

  return (
    <div className={`plano ${className}`} style={{ height: alto }}>
      <MapContainer
        center={[centro.lat, centro.lng]}
        zoom={cartografia?.zoom ?? zoom}
        minZoom={cartografia?.zoomMinimo ?? 11}
        maxZoom={cartografia?.zoomMaximo ?? 19}
        zoomControl={false}
        attributionControl={true}
        style={{ height: '100%', width: '100%' }}
        scrollWheelZoom
      >
        <CapaBase url={capaBase} respaldo={cartografia?.capaRespaldo} atribucion={atribucion} />
        {children}
      </MapContainer>
    </div>
  )
}

/**
 * Tesela con respaldo: si la capa principal falla (como le pasaba a la del
 * IGAC — 404 documentado), Leaflet reintenta con `capaRespaldo` en vez de
 * dejar rectángulos grises. `errorTileUrl` no sirve aquí porque es por tesela,
 * no por capa completa, así que se detecta con el evento `tileerror` del
 * propio Leaflet y se cambia la URL de la capa una sola vez.
 */
function CapaBase({ url, respaldo, atribucion }) {
  const map = useMap()

  useEffect(() => {
    if (!respaldo) return undefined
    let conmutada = false
    const alFallar = () => {
      if (conmutada) return
      conmutada = true
      map.eachLayer((capa) => {
        if (capa instanceof L.TileLayer) {
          capa.setUrl(respaldo)
        }
      })
    }
    map.on('tileerror', alFallar)
    return () => map.off('tileerror', alFallar)
  }, [map, respaldo])

  return <TileLayer url={url} attribution={atribucion} />
}

/**
 * divIcon con el ícono real del sitio (mismo set de `Icon.jsx`), con la misma
 * forma que ya tenía `.plano__marca` (círculo, borde de color). `L.divIcon`
 * recibe HTML plano, no JSX: `renderToStaticMarkup` convierte el ícono de
 * React a la cadena que Leaflet necesita, sin duplicar los trazos SVG.
 */
function iconoMarca(color, nombreIcono) {
  const svg = renderToStaticMarkup(<Icon name={nombreIcono} size={15} stroke={2} />)
  return L.divIcon({
    className: '',
    html: `<span class="plano__marca" style="position:static;margin:0;color:${color}">${svg}</span>`,
    iconSize: [34, 34],
    iconAnchor: [17, 17],
  })
}

/** Icono grande con la misma forma que ya tenía `.plano__pinPunto`. */
const iconoPin = L.divIcon({
  className: '',
  html: `<span class="plano__pinPunto">${renderToStaticMarkup(<Icon name="pin" size={22} stroke={2} />)}</span>`,
  iconSize: [46, 46],
  iconAnchor: [23, 46],
})

/** Marcador pequeño de un sitio en el mapa general (antes: `.plano__marca` con posición en %). */
export function MarcadorSitio({ sitio, onClick }) {
  return (
    <Marker
      position={[sitio.lat, sitio.lng]}
      icon={iconoMarca(sitio.color, sitio.icono)}
      eventHandlers={onClick ? { click: onClick } : undefined}
    />
  )
}

/**
 * Marcador grande (pin) del sitio activo. Si recibe `children`, se abren en un
 * globo anclado a su posición real (antes: `.plano__globo` en una posición en
 * % fija, que no seguía al mapa al hacer zoom o pan).
 */
export function MarcadorDestino({ punto, children }) {
  const marcador = useRef(null)

  useEffect(() => {
    if (children) marcador.current?.openPopup()
  }, [children])

  if (!punto) return null
  return (
    <Marker position={[punto.lat, punto.lng]} icon={iconoPin} ref={marcador}>
      {children ? (
        <Popup autoClose={false} closeButton={false} className="plano__globoPopup">
          {children}
        </Popup>
      ) : null}
    </Marker>
  )
}

/** Punto del usuario en navegación en vivo: círculo azul con halo de precisión. */
export function MarcadorUsuario({ posicion }) {
  if (!posicion) return null
  const icono = L.divIcon({
    className: '',
    html: '<span class="mapaUsuario__punto"></span>',
    iconSize: [18, 18],
    iconAnchor: [9, 9],
  })
  return <Marker position={[posicion.lat, posicion.lng]} icon={icono} zIndexOffset={1000} />
}

/** Trazado de la ruta. Punteado y en gris cuando el backend la marcó como aproximada. */
export function TrazadoRuta({ geometria, aproximada = false }) {
  if (!geometria?.length) return null
  // ArcGIS entrega [lng, lat]; Leaflet espera [lat, lng].
  const puntos = geometria.map(([lng, lat]) => [lat, lng])
  return (
    <Polyline
      positions={puntos}
      pathOptions={
        aproximada
          ? { color: '#8a8f98', weight: 4, opacity: 0.85, dashArray: '2 10', lineCap: 'round' }
          : { color: 'var(--blue, #0078dc)', weight: 5, opacity: 0.9 }
      }
    />
  )
}

/** Ajusta el encuadre para que quepan todos los puntos dados. Se usa una vez al recibir datos nuevos. */
export function EncuadrarPuntos({ puntos }) {
  const map = useMap()
  useEffect(() => {
    const validos = (puntos ?? []).filter((p) => Number.isFinite(p?.lat) && Number.isFinite(p?.lng))
    if (validos.length < 2) return
    map.fitBounds(
      validos.map((p) => [p.lat, p.lng]),
      { padding: [48, 48] },
    )
  }, [map, puntos])
  return null
}

/**
 * Botón para volver a centrar el mapa en una posición dada sin perder las
 * demás capas (trazado, marcadores). A diferencia de `EncuadrarPuntos`, que
 * solo encuadra una vez al llegar datos nuevos, este responde a un toque del
 * visitante después de que arrastró o alejó el mapa a mano.
 */
export function BotonRecentrar({ posicion, zoom, className = '' }) {
  const map = useMap()
  if (!posicion) return null
  return (
    <button
      type="button"
      className={`plano__btn ${className}`.trim()}
      aria-label="Centrar en mi ubicación"
      style={{ color: 'var(--blue)' }}
      onClick={() => map.flyTo([posicion.lat, posicion.lng], zoom ?? map.getZoom())}
    >
      <Icon name="navigation" size={20} />
    </button>
  )
}

/**
 * Captura el próximo clic sobre el mapa como punto de partida — para cuando
 * el visitante negó el permiso de ubicación (o prefiere marcar otro punto) y
 * aun así quiere ver el trazado. El cursor de cruz avisa que el mapa está en
 * modo de selección antes de que toque en cualquier parte.
 */
export function SelectorPunto({ activo, alElegir }) {
  const map = useMapEvents({
    click(e) {
      if (!activo) return
      alElegir({ lat: e.latlng.lat, lng: e.latlng.lng })
    },
  })

  useEffect(() => {
    map.getContainer().style.cursor = activo ? 'crosshair' : ''
  }, [map, activo])

  return null
}

/**
 * Controles de zoom y ubicación — ahora conectados de verdad al mapa (antes
 * eran botones sin `onClick`). Misma clase CSS que ya existía (`.plano__zoom`,
 * `.plano__btn`): el cambio es funcional, no visual.
 */
export function ControlesZoom({ conUbicacion = false, onUbicacion }) {
  const map = useMap()
  return (
    <div className="plano__zoom">
      <button type="button" className="plano__btn" aria-label="Acercar" onClick={() => map.zoomIn()}>
        +
      </button>
      <button type="button" className="plano__btn" aria-label="Alejar" onClick={() => map.zoomOut()}>
        −
      </button>
      {conUbicacion ? (
        <button
          type="button"
          className="plano__btn"
          aria-label="Mi ubicación"
          style={{ color: 'var(--blue)' }}
          onClick={
            onUbicacion ??
            (() => {
              if (!navigator.geolocation) return
              navigator.geolocation.getCurrentPosition((lectura) => {
                map.flyTo([lectura.coords.latitude, lectura.coords.longitude], 16)
              })
            })
          }
        >
          <Icon name="navigation" size={20} />
        </button>
      ) : null}
    </div>
  )
}
