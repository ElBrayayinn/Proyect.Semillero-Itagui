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

/** Distancia mínima del punto al trazado, para saber si el visitante se salió. */
export function distanciaAlTrazado(punto, geometria) {
  if (!punto || !geometria?.length) return null

  let minima = Infinity
  for (const vertice of geometria) {
    const distancia = metrosEntre(punto, vertice)
    if (distancia !== null && distancia < minima) minima = distancia
  }

  return Number.isFinite(minima) ? minima : null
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
