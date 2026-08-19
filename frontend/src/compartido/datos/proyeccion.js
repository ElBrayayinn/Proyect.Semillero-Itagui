/**
 * Coordenadas geográficas sobre el plano esquemático.
 *
 * `Plano` no es un mapa: es un lienzo con vías dibujadas a mano y pines
 * colocados en porcentajes. Para que los pines sean los sitios reales y no una
 * decoración, se proyecta la latitud y la longitud al rectángulo del lienzo.
 *
 * La proyección es plana a propósito. A la escala de un municipio —unos ocho
 * kilómetros de lado— la curvatura no se nota, y la alternativa (Mercator) solo
 * añadiría error de forma en un dibujo que ya es una aproximación. Lo que sí se
 * corrige es la longitud por el coseno de la latitud, porque sin eso el
 * municipio sale estirado a lo ancho y los sitios del centro se amontonan.
 */

/** Margen interior para que ningún pin quede pegado al borde del lienzo. */
const MARGEN = 8

/** Encuadre mínimo en grados: con pocos puntos, sin esto se ven separadísimos. */
const ENCUADRE_MINIMO = 0.012

const GRADOS_A_RADIANES = Math.PI / 180

/**
 * Calcula el encuadre que contiene todos los puntos.
 * @param {Array<{lat:number, lng:number}>} puntos
 * @returns {{lat:number, lng:number, altoLat:number, anchoLng:number}|null}
 */
export function encuadreDe(puntos) {
  const validos = (puntos ?? []).filter(
    (p) => Number.isFinite(p?.lat) && Number.isFinite(p?.lng),
  )
  if (!validos.length) return null

  const lats = validos.map((p) => p.lat)
  const lngs = validos.map((p) => p.lng)

  const latMedia = (Math.min(...lats) + Math.max(...lats)) / 2
  const lngMedia = (Math.min(...lngs) + Math.max(...lngs)) / 2

  // Un grado de longitud mide menos que uno de latitud, y tanto menos cuanto
  // más lejos del ecuador. Se compara en «grados de latitud equivalentes».
  const compresion = Math.cos(latMedia * GRADOS_A_RADIANES)

  const altoLat = Math.max(Math.max(...lats) - Math.min(...lats), ENCUADRE_MINIMO)
  const anchoLat = Math.max(
    (Math.max(...lngs) - Math.min(...lngs)) * compresion,
    ENCUADRE_MINIMO,
  )

  /// El encuadre se cuadra al lado mayor para no deformar las distancias.
  const lado = Math.max(altoLat, anchoLat)

  return {
    lat: latMedia,
    lng: lngMedia,
    altoLat: lado,
    anchoLng: lado / compresion,
  }
}

/**
 * Posición de un punto dentro del lienzo, en porcentajes listos para CSS.
 * @param {{lat:number, lng:number}} punto
 * @param {{lat:number, lng:number, altoLat:number, anchoLng:number}} encuadre
 * @returns {{left:string, top:string}|null}
 */
export function proyectar(punto, encuadre) {
  if (!encuadre || !Number.isFinite(punto?.lat) || !Number.isFinite(punto?.lng)) return null

  const util = 100 - MARGEN * 2
  const x = (punto.lng - encuadre.lng) / encuadre.anchoLng + 0.5
  /// El eje vertical se invierte: más latitud es más al norte, o sea más arriba.
  const y = 0.5 - (punto.lat - encuadre.lat) / encuadre.altoLat

  return {
    left: `${(MARGEN + x * util).toFixed(2)}%`,
    top: `${(MARGEN + y * util).toFixed(2)}%`,
  }
}
