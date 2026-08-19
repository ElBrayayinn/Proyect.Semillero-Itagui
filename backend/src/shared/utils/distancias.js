/**
 * Distancias geograficas.
 *
 * Sirven para «sitios cercanos», para el orden de las paradas del planificador
 * y como respaldo cuando ArcGIS no responde: en ese caso el portal muestra la
 * distancia en linea recta y lo advierte, en vez de romper la vista.
 */

const RADIO_TIERRA_M = 6_371_000
const aRadianes = (grados) => (grados * Math.PI) / 180

/**
 * Distancia en metros entre dos coordenadas (formula del haversine).
 * @param {{lat:number, lng:number}} a
 * @param {{lat:number, lng:number}} b
 */
export function distanciaMetros(a, b) {
  if (!esCoordenada(a) || !esCoordenada(b)) return null

  const dLat = aRadianes(b.lat - a.lat)
  const dLng = aRadianes(b.lng - a.lng)
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(aRadianes(a.lat)) * Math.cos(aRadianes(b.lat)) * Math.sin(dLng / 2) ** 2

  return Math.round(2 * RADIO_TIERRA_M * Math.asin(Math.sqrt(h)))
}

/** ¿El punto tiene coordenadas usables? */
export const esCoordenada = (p) =>
  p != null && Number.isFinite(Number(p.lat)) && Number.isFinite(Number(p.lng))

/** Coordenada de un sitio de la base, donde lat y lng son Decimal de Prisma. */
export const puntoDe = (sitio) =>
  sitio?.latitud != null && sitio?.longitud != null
    ? { lat: Number(sitio.latitud), lng: Number(sitio.longitud) }
    : null

/** 850 → "850 m"; 2400 → "2,4 km". */
export function distanciaTexto(metros) {
  if (metros == null) return null
  if (metros < 1000) return `${Math.round(metros / 10) * 10} m`
  return `${(metros / 1000).toFixed(1).replace('.', ',')} km`
}

/** 95 → "1 h 35 min". Los minutos sueltos se dicen en minutos. */
export function duracionTexto(minutos) {
  if (minutos == null) return null
  const total = Math.round(minutos)
  if (total < 60) return `${total} min`
  const horas = Math.floor(total / 60)
  const resto = total % 60
  const parteHoras = `${horas} h`
  return resto === 0 ? parteHoras : `${parteHoras} ${resto} min`
}

/**
 * Minutos de caminata a paso llano. 4,5 km/h es el ritmo que usa la
 * Secretaria para estimar recorridos urbanos con paradas.
 */
export const minutosCaminando = (metros) => (metros == null ? null : Math.round(metros / 75))

/**
 * Recuadro geografico alrededor de un punto, para acotar la consulta a la base.
 *
 * Se usa el grado de meridiano mas corto —110.574 m, el del ecuador— y no un
 * promedio: el recuadro debe pecar de grande. Si se quedara corto, la base
 * descartaria sitios que si estan dentro del radio y «cercanos» mentiria; si
 * sobra, el filtro por distancia real los descarta despues sin coste.
 */
export function recuadro({ lat, lng }, radioMetros) {
  const METROS_POR_GRADO = 110_574
  const gradosLat = radioMetros / METROS_POR_GRADO
  const gradosLng = radioMetros / (METROS_POR_GRADO * Math.cos(aRadianes(lat)) || 1)
  return {
    latMin: lat - gradosLat,
    latMax: lat + gradosLat,
    lngMin: lng - gradosLng,
    lngMax: lng + gradosLng,
  }
}
