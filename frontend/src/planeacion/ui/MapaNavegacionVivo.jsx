// src/planeacion/ui/MapaNavegacionVivo.jsx
//
// Mapa de la navegación en vivo, con MapLibre GL en vez de Leaflet. Es el
// único mapa del portal que lo necesita —cámara que sigue y rota con el
// visitante, inclinación 3D, basemap vectorial de ArcGIS— porque es el único
// que dibuja un trayecto en tiempo real. El resto de mapas del portal
// (MapaSitios, «Cómo llegar» en la ficha) son informativos, no tienen nada
// que seguir, y se quedan en Leaflet: cambiarlos sería puro riesgo sin
// beneficio.
//
// Adaptado de `InteractiveMap.jsx` de Turismo-Arcgis, pero con dos
// diferencias que vienen de cómo está hecho el motor de navegación aquí:
//
//  · El navegador rara vez entrega `coords.heading`/`coords.speed` yendo a
//    pie, y `NavegacionContexto` no los expone —solo guarda `{lat, lng,
//    precision}`—. Así que el rumbo de marcha no es un respaldo para cuando
//    falta el del GPS: es el único camino, y se calcula comparando dos
//    lecturas de posición.
//  · El halo de precisión usa `posicion.precision`, el nombre que le dio el
//    contexto a `coords.accuracy`.
//
// Este portal no tiene tema oscuro (ver `compartido/estilos/tokens.css`), así
// que a diferencia de Turismo-Arcgis no hay variante "navigation-night" del
// basemap ni recálculo de colores al cambiar de tema.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Map, { Marker, Source, Layer } from 'react-map-gl/maplibre'
import 'maplibre-gl/dist/maplibre-gl.css'

import Icon from '@/compartido/ui/Icon.jsx'
import api from '@/compartido/datos/api.js'
import { metrosEntre } from '../datos/navegacion-viva.js'
import useNavegacion, { ESTADOS } from '../datos/NavegacionContexto.jsx'
import '../estilos/mapa-navegacion.css'

// Zoom cercano mientras se navega: hace falta para leer bien la calle y la
// esquina que sigue, no solo dónde queda el destino.
const ZOOM_NAVEGACION = 17
// Inclinación de la cámara al navegar (grados): el mismo toque 3D de Waze/Google.
const PITCH_NAVEGACION = 50

// Por encima de esta velocidad (km/h) se asume vehículo, no caminata: un
// peatón rápido no pasa de ~7 km/h. En vehículo el GPS llega más ruidoso y
// más espaciado en distancia, así que la cámara necesita responder distinto
// (suavizado menos agresivo, duración de easeTo más corta) para no ir a la
// zaga de un giro real ni oscilar entre lecturas.
const VELOCIDAD_VEHICULO_KMH = 15

// Por encima de esta precisión (metros de `coords.accuracy`) el GPS está muy
// degradado -- típico de estar bajo techo/indoor. Una lectura así puede saltar
// varios metros en direcciones aleatorias sin que el visitante se haya movido
// realmente, y ese ruido no debe girar la flecha de navegación.
const PRECISION_DEGRADADA_M = 30

// Respaldo si ArcGIS no está disponible (sin credenciales, o el token vence
// mal): un basemap vectorial sin token, igual que el que usa el ruteo cuando
// ArcGIS no responde.
const CARTO_RESPALDO = 'https://basemaps.cartocdn.com/gl/voyager-gl-style/style.json'

const estiloArcgis = (token) =>
  `https://basemapstyles-api.arcgis.com/arcgis/rest/services/styles/v2/styles/arcgis/navigation?token=${encodeURIComponent(token)}`

/**
 * Token del basemap, pedido una sola vez por carga de página y compartido
 * entre las dos instancias del mapa (la tarjeta embebida y la de pantalla
 * completa no conviven, pero el visitante puede abrir y cerrar la ampliada
 * varias veces en un mismo paseo): no hay razón para volver a pedirlo cada
 * vez que se monta el componente.
 */
let promesaToken = null
function pedirTokenBasemap() {
  // Solo se cachea un token que sí llegó: un fallo transitorio de red en la
  // primera carga no puede condenar el resto de la sesión al respaldo de
  // CARTO para siempre, sin más intentos.
  promesaToken ??= api
    .obtener('/mapa/token')
    .then((datos) => datos?.token || null)
    .catch(() => null)
  return promesaToken.then((token) => {
    if (!token) promesaToken = null
    return token
  })
}

// ─── Geometría auxiliar (todo en [lng, lat], el orden que piden GeoJSON/MapLibre) ───

const RADIO_TIERRA_M = 6371000
const A_RADIANES = Math.PI / 180

/** Punto a `distM` metros y `rumboDeg` grados de (lat,lng). Para dibujar el halo de precisión. */
function puntoDestino(lat, lng, rumboDeg, distM) {
  const d = distM / RADIO_TIERRA_M
  const br = rumboDeg * A_RADIANES
  const lat1 = lat * A_RADIANES
  const lng1 = lng * A_RADIANES
  const lat2 = Math.asin(Math.sin(lat1) * Math.cos(d) + Math.cos(lat1) * Math.sin(d) * Math.cos(br))
  const lng2 =
    lng1 + Math.atan2(Math.sin(br) * Math.sin(d) * Math.cos(lat1), Math.cos(d) - Math.sin(lat1) * Math.sin(lat2))
  return [(lng2 * 180) / Math.PI, (lat2 * 180) / Math.PI]
}

/** Polígono (círculo) del halo de precisión del GPS, en metros. */
function circuloGeoJSON(lat, lng, radioM, pasos = 48) {
  const anillo = []
  for (let i = 0; i <= pasos; i += 1) anillo.push(puntoDestino(lat, lng, (i / pasos) * 360, radioM))
  return { type: 'Feature', geometry: { type: 'Polygon', coordinates: [anillo] }, properties: {} }
}

/** `tramos.recorrido`/`.restante` llegan en [lat,lng] (ver NavegacionContexto); GeoJSON los quiere al revés. */
function lineaGeoJSON(puntos) {
  if (!puntos || puntos.length < 2) return null
  return {
    type: 'Feature',
    geometry: { type: 'LineString', coordinates: puntos.map(([lat, lng]) => [lng, lat]) },
    properties: {},
  }
}

/** Rumbo inicial (0–360, horario desde el norte) para ir de `a` a `b`, ambos `{lat,lng}`. */
function rumboEntre(a, b) {
  const lat1 = a.lat * A_RADIANES
  const lat2 = b.lat * A_RADIANES
  const dLng = (b.lng - a.lng) * A_RADIANES
  const y = Math.sin(dLng) * Math.cos(lat2)
  const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng)
  return ((Math.atan2(y, x) / A_RADIANES) + 360) % 360
}

/**
 * Mezcla circular de dos rumbos (0–360), para suavizar el ruido del GPS o la
 * brújula. El promedio se hace por componentes coseno/seno (vector unitario),
 * no aritméticamente sobre los grados: así cruzar el límite norte (0/360°)
 * no produce un salto visual (p. ej. 359° y 1° promedian a 0°, no a 180°).
 */
function suavizarRumbo(anterior, nuevo, factor = 0.35) {
  if (anterior == null) return nuevo
  const ar = anterior * A_RADIANES
  const nr = nuevo * A_RADIANES
  const x = Math.cos(ar) * (1 - factor) + Math.cos(nr) * factor
  const y = Math.sin(ar) * (1 - factor) + Math.sin(nr) * factor
  return ((Math.atan2(y, x) / A_RADIANES) + 360) % 360
}

/**
 * Posición DIBUJADA del usuario, deslizada entre lecturas reales del GPS
 * (llegan más o menos una por segundo) para que el punto no salte de golpe.
 * El avance sobre la ruta y la cámara siguen leyendo la posición real del
 * contexto —esto solo suaviza lo visual.
 */
function usePosicionAnimada(objetivo, duracionMs = 600) {
  const [mostrada, setMostrada] = useState(objetivo)
  const mostradaRef = useRef(objetivo)
  const rafRef = useRef(null)

  useEffect(() => {
    if (!objetivo) return undefined

    const origen = mostradaRef.current
    if (!origen) {
      mostradaRef.current = objetivo
      setMostrada(objetivo)
      return undefined
    }

    if (rafRef.current) cancelAnimationFrame(rafRef.current)
    let inicio = null
    const paso = (t) => {
      if (inicio == null) inicio = t
      const avance = Math.min(1, (t - inicio) / duracionMs)
      const suavizado = 1 - (1 - avance) ** 3 // ease-out cúbico
      const punto = {
        lat: origen.lat + (objetivo.lat - origen.lat) * suavizado,
        lng: origen.lng + (objetivo.lng - origen.lng) * suavizado,
      }
      mostradaRef.current = punto
      setMostrada(punto)
      if (avance < 1) rafRef.current = requestAnimationFrame(paso)
    }
    rafRef.current = requestAnimationFrame(paso)

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [objetivo?.lat, objetivo?.lng, duracionMs])

  return objetivo ? mostrada : null
}

/** Flecha de navegación del usuario (SVG). Diseño ya cerrado: no tocar la forma. */
function FlechaUsuario({ rotacion }) {
  return (
    <div className="mapaNav__flecha" style={{ transform: `rotate(${rotacion}deg)` }}>
      <svg width="36" height="36" viewBox="0 0 36 36" aria-hidden="true">
        <circle className="mapaNav__flechaHalo" cx="18" cy="18" r="16" />
        <path className="mapaNav__flechaForma" d="M18 5 L28 29 L18 23 L8 29 Z" />
      </svg>
    </div>
  )
}

/**
 * @param {number|string} alto Alto del marco, en px o cualquier valor de CSS
 *   (`"100%"` para la vista a pantalla completa).
 * @param {string} className Se suma a `.plano`, igual que hacía `<Mapa>`.
 * @param {import('react').ReactNode} children Botones flotantes propios de
 *   quien lo use (expandir, cerrar): el recentrado ya lo resuelve este
 *   componente, que es quien conoce la cámara.
 */
export default function MapaNavegacionVivo({ alto = 170, className = '', children }) {
  const { estado, destino, ruta, posicion, tramos } = useNavegacion()

  const mapRef = useRef(null)
  const [mapListo, setMapListo] = useState(false)

  // Token del basemap de ArcGIS (null → se usa el respaldo de CARTO).
  const [token, setToken] = useState(null)
  const [tokenListo, setTokenListo] = useState(false)
  // Se activa si ArcGIS rechaza el token ya en uso: se cae al respaldo.
  const [arcgisFallo, setArcgisFallo] = useState(false)
  const [mapError, setMapError] = useState(null)

  useEffect(() => {
    let vivo = true
    pedirTokenBasemap().then((t) => {
      if (!vivo) return
      setToken(t)
      setTokenListo(true)
    })
    return () => {
      vivo = false
    }
  }, [])

  const posicionAnimada = usePosicionAnimada(posicion ? { lat: posicion.lat, lng: posicion.lng } : null)

  // La cámara sigue al visitante mientras dura la navegación, salvo que él
  // mismo arrastre el mapa: ahí se le devuelve el control por completo y solo
  // se ofrece un botón para retomar el seguimiento, en vez de pelearle el gesto.
  const [siguiendo, setSiguiendo] = useState(true)

  // ─── Rumbo de marcha ──────────────────────────────────────
  // El navegador rara vez entrega `coords.heading` yendo a pie (y el contexto
  // ni siquiera lo pide): el rumbo se deduce comparando la posición actual
  // contra la última lo bastante distinta. Por debajo de tres metros es ruido
  // del GPS quieto, no un giro real; se deja la muestra vieja como referencia
  // para que la distancia se acumule hasta que sí valga la pena recalcular.
  const ultimaMuestraRef = useRef(null)
  const ultimaMuestraTiempoRef = useRef(null)
  const rumboMovRef = useRef(null)
  // Velocidad estimada del visitante (m/s), en ref (no state) porque solo
  // sirve para elegir constantes de cámara en el próximo easeTo: no debe
  // disparar un render por sí sola.
  const velocidadRef = useRef(0)
  const [rumboMovimiento, setRumboMovimiento] = useState(null)
  const [enMovimiento, setEnMovimiento] = useState(false)

  // El contexto de navegación se reutiliza entre sitios (el panel sobrevive
  // a un `terminar()` → `iniciar()` sin desmontar este mapa): sin este
  // reinicio, la primera lectura del viaje nuevo se compararía contra la
  // última posición conocida del viaje ANTERIOR, generando una muestra de
  // rumbo/velocidad falsa por un tick. `CALCULANDO` es el estado que marca
  // el arranque de cada viaje, tanto el primero como cualquier reutilización.
  useEffect(() => {
    if (estado !== ESTADOS.CALCULANDO) return
    ultimaMuestraRef.current = null
    ultimaMuestraTiempoRef.current = null
    rumboMovRef.current = null
    velocidadRef.current = 0
    setRumboMovimiento(null)
    setEnMovimiento(false)
  }, [estado])

  useEffect(() => {
    if (!posicion) return
    const actual = { lat: posicion.lat, lng: posicion.lng }
    const anterior = ultimaMuestraRef.current
    if (!anterior) {
      ultimaMuestraRef.current = actual
      ultimaMuestraTiempoRef.current = Date.now()
      return
    }
    const metros = metrosEntre(anterior, actual)
    // Precisión degradada (GPS indoor/débil): la referencia de posición SÍ se
    // actualiza más abajo (para no perderla cuando la señal mejore), pero el
    // cálculo y aplicación del rumbo se salta -- el "desplazamiento" que
    // reportó esta lectura es probablemente ruido del propio GPS, no un giro
    // real del visitante.
    const precisionConfiable = !(posicion.precision > PRECISION_DEGRADADA_M)
    if (metros !== null && metros > 3 && precisionConfiable) {
      const ahora = Date.now()
      const segundosTranscurridos = (ahora - (ultimaMuestraTiempoRef.current ?? ahora)) / 1000
      if (segundosTranscurridos > 0) velocidadRef.current = metros / segundosTranscurridos
      const factorSuavizado = velocidadRef.current * 3.6 >= VELOCIDAD_VEHICULO_KMH ? 0.5 : 0.35
      rumboMovRef.current = suavizarRumbo(rumboMovRef.current, rumboEntre(anterior, actual), factorSuavizado)
      setRumboMovimiento(Math.round(rumboMovRef.current))
      setEnMovimiento(true)
      ultimaMuestraRef.current = actual
      ultimaMuestraTiempoRef.current = ahora
    } else {
      // Se actualizan posición Y tiempo juntas: dejar el tiempo atrás
      // corrompería la próxima velocidad calculada cuando la precisión se
      // recupere (el intervalo se mediría desde antes de esta lectura
      // degradada, inflando `segundosTranscurridos` y subestimando la
      // velocidad real justo cuando más importa distinguir vehículo/peatón).
      if (metros !== null && metros > 3) {
        ultimaMuestraRef.current = actual
        ultimaMuestraTiempoRef.current = Date.now()
      }
      setEnMovimiento(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [posicion?.lat, posicion?.lng])

  // ─── Brújula del teléfono ───────────────────────────────────
  // Solo importa cuando el visitante está detenido (moviéndose ya manda el
  // rumbo de marcha de arriba). iOS 13+ exige pedir permiso con un toque
  // dedicado; como este mapa no tiene ese gesto propio, ahí se deja sin
  // activar —la flecha se queda apuntando a la última dirección de marcha,
  // preferible a girar con el ruido crudo del sensor sin permiso real.
  const [rumboBrujula, setRumboBrujula] = useState(null)
  useEffect(() => {
    const requierePermiso =
      typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function'
    if (requierePermiso) return undefined

    const suavRef = { current: null }
    const manejar = (e) => {
      let crudo = null
      if (typeof e.webkitCompassHeading === 'number' && !Number.isNaN(e.webkitCompassHeading)) {
        crudo = e.webkitCompassHeading
      } else if (e.absolute === true && typeof e.alpha === 'number') {
        const anguloPantalla = (typeof screen !== 'undefined' && screen.orientation?.angle) || 0
        crudo = (360 - e.alpha + anguloPantalla) % 360
      }
      if (crudo == null) return
      suavRef.current = suavizarRumbo(suavRef.current, crudo)
      setRumboBrujula(Math.round(suavRef.current))
    }
    window.addEventListener('deviceorientationabsolute', manejar, true)
    window.addEventListener('deviceorientation', manejar, true)
    return () => {
      window.removeEventListener('deviceorientationabsolute', manejar, true)
      window.removeEventListener('deviceorientation', manejar, true)
    }
  }, [])

  const mapStyle = useMemo(() => {
    if (token && !arcgisFallo) return estiloArcgis(token)
    return CARTO_RESPALDO
  }, [token, arcgisFallo])

  // Asegura el token en TODA petición a ArcGIS (tiles, glyphs, sprites), no
  // solo en la URL del estilo: si el servicio no las devuelve ya firmadas, el
  // mapa se quedaría en blanco a medio cargar.
  const transformRequest = useCallback(
    (url) => {
      if (token && url.includes('.arcgis.com') && !/[?&]token=/.test(url)) {
        return { url: `${url}${url.includes('?') ? '&' : '?'}token=${encodeURIComponent(token)}` }
      }
      return { url }
    },
    [token],
  )

  // En marcha: la cámara sigue y rota con el visitante. En llegada, se aplana.
  const enSeguimiento = estado === ESTADOS.EN_MARCHA

  // ─── Cámara ───────────────────────────────────────────────
  useEffect(() => {
    if (!mapListo || !siguiendo || !posicion) return
    const map = mapRef.current
    if (!map) return

    if (enSeguimiento) {
      // Precisión degradada (GPS indoor/débil): el rumbo ya se congela más
      // arriba, pero el centro de la cámara igual seguía cada lectura ruidosa
      // -- el visitante veía el mapa "temblar" aunque la flecha no girara.
      // Una duración larga y suave absorbe ese ruido en vez de perseguirlo.
      const degradada = posicion.precision > PRECISION_DEGRADADA_M
      // En vehículo el GPS llega más espaciado en distancia: una duración
      // más corta hace que la cámara alcance la posición real más rápido en
      // vez de quedarse visiblemente atrás.
      const duracionCamara = degradada
        ? 1500
        : velocidadRef.current * 3.6 >= VELOCIDAD_VEHICULO_KMH
          ? 300
          : 600
      map.easeTo({
        center: [posicion.lng, posicion.lat],
        bearing: rumboMovimiento ?? map.getBearing(),
        pitch: PITCH_NAVEGACION,
        zoom: Math.max(map.getZoom(), ZOOM_NAVEGACION),
        duration: duracionCamara,
      })
    } else {
      // Llegada: la marcha terminó, se aplana la cámara sobre el destino.
      map.easeTo({ center: [posicion.lng, posicion.lat], bearing: 0, pitch: 0, duration: 500 })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapListo, siguiendo, enSeguimiento, posicion?.lat, posicion?.lng, rumboMovimiento])

  // Encuadre único al recibir la ruta inicial: de ahí en adelante la cámara
  // de seguimiento de arriba toma el control. Tras un recálculo por desvío
  // NO se repite mientras el seguimiento sigue activo: `fitBounds` sin
  // `bearing`/`pitch` explícitos los resetea a 0 (norte arriba, plano), lo
  // que deshacía el course-up de la navegación justo en el momento
  // —desviarse— en que el visitante más necesita que la cámara no le pegue
  // un giro brusco. `ruta.recalculada` es la marca que ya pone el backend
  // (`rutas.service.js`) para distinguir un recálculo de la ruta con la que
  // arrancó la navegación. Si el visitante ya había arrastrado el mapa
  // (`!siguiendo`), el encuadre de la cámara de seguimiento de arriba no va
  // a actuar, así que aquí sí se reencuadra: es la única forma en que vería
  // la ruta recalculada.
  useEffect(() => {
    if (!mapListo || !ruta?.geometria?.length || (ruta.recalculada && siguiendo)) return
    const map = mapRef.current
    if (!map) return
    let oeste = Infinity
    let sur = Infinity
    let este = -Infinity
    let norte = -Infinity
    for (const [lng, lat] of ruta.geometria) {
      if (lng < oeste) oeste = lng
      if (lng > este) este = lng
      if (lat < sur) sur = lat
      if (lat > norte) norte = lat
    }
    map.fitBounds([[oeste, sur], [este, norte]], { padding: 60, duration: 500 })
  }, [mapListo, ruta, siguiendo])

  if (!posicion || !tokenListo) {
    return (
      <div className={`plano mapaNav__cargando ${className}`} style={{ height: alto }}>
        <span className="t-small">Cargando el mapa…</span>
      </div>
    )
  }

  // Rotación de la flecha:
  //  - En seguimiento: el mapa ya gira (course-up), la flecha apunta arriba.
  //  - Moviéndose sin seguimiento (el visitante arrastró el mapa): manda el
  //    rumbo de marcha.
  //  - Detenido: manda la brújula si hay, o el último rumbo de marcha conocido.
  const rotacionFlecha = enSeguimiento
    ? 0
    : enMovimiento && rumboMovimiento != null
      ? rumboMovimiento
      : rumboBrujula ?? rumboMovimiento ?? 0

  const haloVisible = posicion.precision > 25 && posicionAnimada

  return (
    <div className={`plano ${className}`} style={{ height: alto }}>
      <Map
        ref={mapRef}
        onLoad={() => {
          setMapListo(true)
          setMapError(null)
        }}
        initialViewState={{
          longitude: posicion.lng,
          latitude: posicion.lat,
          zoom: ZOOM_NAVEGACION,
          pitch: enSeguimiento ? PITCH_NAVEGACION : 0,
        }}
        mapStyle={mapStyle}
        transformRequest={transformRequest}
        onError={(e) => {
          const status = e?.error?.status
          // Si ArcGIS rechaza el token (auth), se cambia al respaldo de CARTO
          // en vez de dejar el mapa en blanco.
          if (token && !arcgisFallo && [401, 403, 498, 499].includes(status)) {
            setArcgisFallo(true)
            return
          }
          if (!mapListo) setMapError('El mapa base no cargó. Revisa tu conexión.')
        }}
        onDragStart={() => setSiguiendo(false)}
        attributionControl={{ compact: true }}
        style={{ width: '100%', height: '100%' }}
      >
        {/* Halo de precisión del GPS: transparencia honesta sobre el error. */}
        {haloVisible && (
          <Source
            id="halo-precision"
            type="geojson"
            data={circuloGeoJSON(posicionAnimada.lat, posicionAnimada.lng, posicion.precision)}
          >
            <Layer id="halo-precision-fill" type="fill" paint={{ 'fill-color': '#0078dc', 'fill-opacity': 0.08 }} />
            <Layer
              id="halo-precision-line"
              type="line"
              paint={{ 'line-color': '#0078dc', 'line-opacity': 0.3, 'line-width': 1 }}
            />
          </Source>
        )}

        {/* Trazado: lo recorrido se atenúa, lo que falta va destacado. */}
        {lineaGeoJSON(tramos?.recorrido) && (
          <Source id="ruta-recorrida" type="geojson" data={lineaGeoJSON(tramos.recorrido)}>
            <Layer
              id="ruta-recorrida-linea"
              type="line"
              layout={{ 'line-cap': 'round', 'line-join': 'round' }}
              paint={{ 'line-color': '#a7b0c2', 'line-width': 5, 'line-opacity': 0.7 }}
            />
          </Source>
        )}
        {lineaGeoJSON(tramos?.restante) && (
          <Source id="ruta-restante" type="geojson" data={lineaGeoJSON(tramos.restante)}>
            <Layer
              id="ruta-restante-linea"
              type="line"
              layout={{ 'line-cap': 'round', 'line-join': 'round' }}
              // Punteada y gris cuando el backend degradó a línea recta
              // (`rutaAproximada`): mismo criterio que `TrazadoRuta` en
              // Mapa.jsx — una recta sólida sobre las manzanas se leería como
              // una ruta real que no existe.
              paint={
                ruta?.rutaAproximada
                  ? { 'line-color': '#8a8f98', 'line-width': 5, 'line-opacity': 0.85, 'line-dasharray': [1, 2] }
                  : { 'line-color': '#0078dc', 'line-width': 6, 'line-opacity': 0.9 }
              }
            />
          </Source>
        )}

        {/* Marcador del sitio destino: mismo círculo que ya usaba el mapa de Leaflet. */}
        {destino?.ubicacion && (
          <Marker longitude={destino.ubicacion.lng} latitude={destino.ubicacion.lat} anchor="bottom">
            <div className="plano__pinPunto">
              <Icon name="pin" size={22} stroke={2} />
            </div>
          </Marker>
        )}

        {/* Marcador del usuario: flecha de navegación. */}
        {posicionAnimada && (
          <Marker
            longitude={posicionAnimada.lng}
            latitude={posicionAnimada.lat}
            anchor="center"
            rotationAlignment="viewport"
          >
            <FlechaUsuario rotacion={rotacionFlecha} />
          </Marker>
        )}
      </Map>

      {/* Diagnóstico: ni ArcGIS ni el respaldo de CARTO lograron cargar. */}
      {mapError && (
        <div className="mapaNav__error">
          <span>{mapError}</span>
          <button type="button" onClick={() => setMapError(null)} aria-label="Cerrar aviso">
            ×
          </button>
        </div>
      )}

      {/* Volver a centrar la cámara sobre el visitante tras mover el mapa a mano. */}
      {!siguiendo && (
        <button
          type="button"
          className="plano__btn navViva__recentrar"
          aria-label="Centrar en mi ubicación"
          onClick={() => setSiguiendo(true)}
        >
          <Icon name="navigation" size={20} />
        </button>
      )}

      {children}
    </div>
  )
}
