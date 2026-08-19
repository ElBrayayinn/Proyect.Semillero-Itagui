/**
 * Tareas periodicas del servidor.
 *
 * No se usa cron del sistema ni una libreria de planificacion: la unica tarea
 * diaria del portal es recalcular plazos, y un temporizador que despierta a
 * una hora de Colombia resuelve el problema sin anadir una dependencia ni un
 * servicio mas que operar.
 *
 * Cada tarea se protege a si misma: si falla, se anota y el programador sigue
 * vivo para el dia siguiente.
 */

import logger from './logger.js'
import { partesLocales } from '../utils/fechas.js'

const UN_DIA_MS = 24 * 60 * 60 * 1000

/** Milisegundos que faltan para la proxima vez que sean las `hora:minuto` en Colombia. */
export function faltaHasta(hora, minuto = 0, ahora = new Date()) {
  const local = partesLocales(ahora)
  const minutosAhora = local.hora * 60 + local.minuto + local.segundo / 60
  const minutosObjetivo = hora * 60 + minuto

  const diferencia = minutosObjetivo - minutosAhora
  const minutosFaltantes = diferencia > 0 ? diferencia : diferencia + 24 * 60
  return Math.round(minutosFaltantes * 60 * 1000)
}

/** Ejecuta una tarea atrapando cualquier fallo. */
async function ejecutar(nombre, tarea) {
  try {
    await tarea()
  } catch (error) {
    logger.error(`La tarea «${nombre}» falló`, { detalle: error.message })
  }
}

/**
 * Programa una tarea para que corra todos los dias a una hora de Colombia.
 *
 * @param {string} nombre
 * @param {() => Promise<any>} tarea
 * @param {{hora:number, minuto?:number, alArrancar?:boolean}} opciones
 * @returns {() => void} Funcion para cancelarla.
 */
export function cadaDiaA(nombre, tarea, { hora, minuto = 0, alArrancar = false }) {
  let intervalo = null

  const espera = faltaHasta(hora, minuto)
  const primera = setTimeout(async () => {
    await ejecutar(nombre, tarea)
    intervalo = setInterval(() => ejecutar(nombre, tarea), UN_DIA_MS)
    intervalo.unref?.()
  }, espera)
  primera.unref?.()

  logger.info(
    `Tarea «${nombre}» programada para dentro de ${Math.round(espera / 60000)} minutos y luego cada 24 h`,
  )

  /// Al arrancar se corre una vez, por si el servidor estuvo caido a esa hora.
  if (alArrancar) ejecutar(nombre, tarea)

  return () => {
    clearTimeout(primera)
    if (intervalo) clearInterval(intervalo)
  }
}
