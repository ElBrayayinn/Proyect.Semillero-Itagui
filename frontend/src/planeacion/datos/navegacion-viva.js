/**
 * Cálculo de la navegación en vivo, sin React de por medio.
 *
 * Se separa del contexto para poder razonarlo y probarlo solo: son cuatro
 * fórmulas —distancia, progreso, ETA y desvío— y ninguna necesita saber qué es
 * un componente.
 */

import api from '@/compartido/datos/api.js'

/** Umbrales del diseño (§8.6). */
export const DESVIO_METROS = 50
export const DESVIO_SEGUNDOS = 15
export const LLEGADA_METROS = 30
/** Antelación con la que se avisa la maniobra que sigue, en metros. */
export const AVISO_PROXIMIDAD_METROS = 60
/** Mínimo entre recálculos automáticos: cada uno es una petición facturable a ArcGIS. */
export const ESPERA_ENTRE_RECALCULOS_SEGUNDOS = 15

const RADIO_TIERRA = 6_371_000
const aRadianes = (grados) => (grados * Math.PI) / 180

/** Distancia entre dos puntos por la fórmula del semiverseno, en metros. */
export function metrosEntre(a, b) {
  if (!a || !b) return null

  const dLat = aRadianes(b.lat - a.lat)
  const dLng = aRadianes(b.lng - a.lng)
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(aRadianes(a.lat)) * Math.cos(aRadianes(b.lat)) * Math.sin(dLng / 2) ** 2

  return Math.round(2 * RADIO_TIERRA * Math.asin(Math.sqrt(s)))
}

/**
 * Un vértice de `geometria` llega como `[lng, lat]` —el orden de ArcGIS, y por
 * tanto el que usa el backend—, no como el `{lat, lng}` que piden las fórmulas
 * de este archivo. Si en algún punto ya llegara normalizado, se deja igual.
 */
function puntoDeVertice(vertice) {
  if (!vertice) return null
  return Array.isArray(vertice) ? { lng: vertice[0], lat: vertice[1] } : vertice
}

/**
 * Ubica el punto sobre la geometría de la ruta: a qué vértice está más cerca,
 * qué tan lejos (la desviación) y cuánto se ha recorrido hasta ahí siguiendo
 * la calle. Con ese recorrido alcanza para partir el trazado en lo ya andado y
 * lo que falta, y para anclar la maniobra activa contra `ruta.indicaciones`.
 *
 * Recorre toda la geometría en cada llamada —más simple que una búsqueda por
 * ventana con memoria— porque una ruta a pie dentro del municipio son a lo
 * sumo unos pocos cientos de vértices: insignificante frente al costo de la
 * propia lectura del GPS. Si el trazado se cruza consigo mismo la proyección
 * podría saltar a un tramo que no es, pero para un paseo dentro de Itagüí ese
 * caso es raro y no justifica la complejidad de recordar por dónde iba.
 *
 * @returns {{distanciaM:number, indice:number, recorridoM:number}|null}
 */
export function partirTrazado(punto, geometria) {
  if (!punto || !geometria?.length) return null

  let minima = Infinity
  let indice = 0
  let recorridoM = 0
  let acumulado = 0

  for (let i = 0; i < geometria.length; i += 1) {
    const vertice = puntoDeVertice(geometria[i])
    if (i > 0) acumulado += metrosEntre(puntoDeVertice(geometria[i - 1]), vertice) ?? 0

    const distancia = metrosEntre(punto, vertice)
    if (distancia !== null && distancia < minima) {
      minima = distancia
      indice = i
      recorridoM = acumulado
    }
  }

  return Number.isFinite(minima) ? { distanciaM: minima, indice, recorridoM } : null
}

/** Distancia mínima del punto al trazado, para saber si el visitante se salió. */
export function distanciaAlTrazado(punto, geometria) {
  return partirTrazado(punto, geometria)?.distanciaM ?? null
}

/**
 * Paso de `ruta.indicaciones` que corresponde a lo recorrido hasta ahora sobre
 * la geometría —el `recorridoM` de `partirTrazado`, no la distancia en línea
 * recta que ya andó el GPS—. Inspirado en `pasoActivo` de Turismo-Arcgis, pero
 * sobre la forma de indicaciones de Semillero: aquí cada paso trae `distancia`
 * suelta en vez de `inicioM`/`finM` precalculados, así que el acumulado se
 * rehace en cada llamada; la lista es corta —un puñado de cruces— y no vale la
 * pena guardarla aparte.
 *
 * @returns {{texto:string, distanciaM:number, indice:number, total:number,
 *            siguienteTexto:string|null}|null}
 */
export function instruccionActiva(indicaciones, recorridoM) {
  if (!indicaciones?.length) return null

  let acumulado = 0
  for (let i = 0; i < indicaciones.length; i += 1) {
    acumulado += indicaciones[i].distancia || 0
    const esElUltimo = i === indicaciones.length - 1
    // Primer paso que todavía no se ha terminado de andar, con un metro de
    // margen para no saltar de paso por el ruido del GPS justo en el cruce.
    if (recorridoM < acumulado - 1 || esElUltimo) {
      return {
        texto: indicaciones[i].texto,
        distanciaM: Math.max(0, Math.round(acumulado - recorridoM)),
        indice: i,
        total: indicaciones.length,
        siguienteTexto: indicaciones[i + 1]?.texto ?? null,
      }
    }
  }
  return null
}

/**
 * Progreso sobre distancia recorrida contra el total, no sobre lo que falta en
 * línea recta: quien rodea una manzana avanza, aunque el destino no se acerque.
 */
export function progresoDe({ recorridoMetros, totalMetros }) {
  if (!totalMetros) return 0
  return Math.min(100, Math.round((recorridoMetros / totalMetros) * 100))
}

/**
 * Minutos que faltan, con la velocidad real del visitante.
 *
 * Debajo de 0,3 m/s (una parada en un semáforo, o el GPS oscilando quieto) la
 * velocidad medida no significa nada y la ETA se dispararía a horas: en ese
 * caso se usa la que estimó el servidor.
 */
export function etaMinutos({ restanteMetros, metrosPorSegundo, respaldoSegundos }) {
  if (!metrosPorSegundo || metrosPorSegundo < 0.3) {
    return respaldoSegundos ? Math.round(respaldoSegundos / 60) : null
  }
  return Math.max(1, Math.round(restanteMetros / metrosPorSegundo / 60))
}

/** Velocidad media del tramo ya recorrido, en metros por segundo. */
export function velocidadMedia({ recorridoMetros, segundosTranscurridos }) {
  if (!segundosTranscurridos) return null
  return recorridoMetros / segundosTranscurridos
}

// --- API -------------------------------------------------------------------

export const calcularRuta = (peticion) => api.crear('/rutas/calcular', peticion)
export const recalcularRuta = (peticion) => api.crear('/rutas/recalcular', peticion)
export const rutaDeRecorrido = (id, peticion) => api.crear(`/rutas/recorrido/${id}`, peticion)
export const confirmarLlegada = (peticion) => api.crear('/rutas/llegada', peticion)
