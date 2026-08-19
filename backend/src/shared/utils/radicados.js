/**
 * Radicados de los tramites ciudadanos.
 *
 * Dos series independientes, como exige el diseno:
 *   TUR-AAAA-NNNN   solicitudes de registro
 *   PQRS-AAAA-NNNN  peticiones, quejas, reclamos, sugerencias y felicitaciones
 *
 * El consecutivo se reinicia cada ano y lo asigna siempre el servidor.
 */

import { partesLocales } from './fechas.js'

export const SERIE_SOLICITUD = 'TUR'
export const SERIE_PQRS = 'PQRS'

/** Arma el radicado a partir de la serie, el año y el consecutivo. */
export function componerRadicado(serie, anio, consecutivo) {
  return `${serie}-${anio}-${String(consecutivo).padStart(4, '0')}`
}

/** Descompone un radicado. Devuelve null si no tiene la forma esperada. */
export function leerRadicado(radicado) {
  const m = /^(TUR|PQRS)-(\d{4})-(\d{4,})$/.exec(String(radicado ?? '').trim().toUpperCase())
  if (!m) return null
  return { serie: m[1], anio: Number(m[2]), consecutivo: Number(m[3]) }
}

/** Año en curso segun la hora de Colombia. */
export const anioActual = () => partesLocales().anio

/**
 * Siguiente consecutivo de una serie.
 *
 * Se calcula dentro de la misma transaccion que crea el registro y con un
 * `SELECT ... FOR UPDATE` sobre las filas del año, para que dos radicaciones
 * simultaneas no reciban el mismo numero.
 *
 * @param {import('@prisma/client').Prisma.TransactionClient} tx
 * @param {'TUR'|'PQRS'} serie
 * @param {number} anio
 */
export async function siguienteConsecutivo(tx, serie, anio) {
  const tabla = serie === SERIE_SOLICITUD ? 'solicitudes_registro' : 'pqrs'
  const prefijo = `${serie}-${anio}-`

  const filas = await tx.$queryRawUnsafe(
    `SELECT radicado FROM ${tabla} WHERE radicado LIKE ? ORDER BY radicado DESC LIMIT 1 FOR UPDATE`,
    `${prefijo}%`,
  )

  if (!filas.length) return 1
  const ultimo = leerRadicado(filas[0].radicado)
  return (ultimo?.consecutivo ?? 0) + 1
}

/**
 * Genera el radicado dentro de una transaccion.
 * @param {import('@prisma/client').Prisma.TransactionClient} tx
 * @param {'TUR'|'PQRS'} serie
 */
export async function generarRadicado(tx, serie) {
  const anio = anioActual()
  const consecutivo = await siguienteConsecutivo(tx, serie, anio)
  return componerRadicado(serie, anio, consecutivo)
}
