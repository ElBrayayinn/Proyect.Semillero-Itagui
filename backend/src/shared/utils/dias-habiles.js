/**
 * Dias habiles colombianos: la base de los plazos de ley de solicitudes y PQRS.
 *
 * Convencion: el dia de radicacion NO cuenta. Un tramite radicado el lunes con
 * plazo de 10 dias habiles vence el decimo dia habil posterior. Es la lectura
 * del articulo 14 de la Ley 1755 de 2015 que aplica la entidad.
 */

import { esDiaNoHabil } from './festivos.js'
import { hoyUTC, sumarDias, finDelDiaLocal } from './fechas.js'

/** Plazos de ley por tipo y subtipo de PQRS, en dias habiles. */
export const PLAZOS_PQRS = {
  PETICION: {
    INTERES_GENERAL: 15,
    SOLICITUD_INFORMACION: 10,
    CONSULTA_ESPECIALIZADA: 30,
    /// Peticion sin subtipo: se trata como de interes general.
    POR_DEFECTO: 15,
  },
  QUEJA: { POR_DEFECTO: 10 },
  RECLAMO: { POR_DEFECTO: 10 },
  SUGERENCIA: { POR_DEFECTO: 15 },
  FELICITACION: { POR_DEFECTO: 15 },
}

/** Plazo de verificacion de una solicitud de registro. */
export const PLAZO_SOLICITUD = 5

/**
 * Dias habiles de plazo para una PQRS.
 * @param {string} tipo
 * @param {string|null} subtipo
 */
export function plazoPqrs(tipo, subtipo) {
  const porTipo = PLAZOS_PQRS[tipo] ?? { POR_DEFECTO: 15 }
  return porTipo[subtipo] ?? porTipo.POR_DEFECTO
}

/**
 * Suma dias habiles a una fecha.
 * @param {Date} desde Date UTC a medianoche.
 * @param {number} dias
 * @returns {Date}
 */
export function sumarDiasHabiles(desde, dias) {
  let fecha = desde
  let restantes = dias
  while (restantes > 0) {
    fecha = sumarDias(fecha, 1)
    if (!esDiaNoHabil(fecha)) restantes -= 1
  }
  return fecha
}

/**
 * Dias habiles entre dos fechas, sin contar la de inicio.
 * Negativo si `hasta` es anterior a `desde`.
 */
export function diasHabilesEntre(desde, hasta) {
  if (hasta.getTime() === desde.getTime()) return 0
  const haciaAtras = hasta < desde
  const [inicio, fin] = haciaAtras ? [hasta, desde] : [desde, hasta]

  let cuenta = 0
  let fecha = inicio
  while (fecha < fin) {
    fecha = sumarDias(fecha, 1)
    if (!esDiaNoHabil(fecha)) cuenta += 1
  }
  return haciaAtras ? -cuenta : cuenta
}

/**
 * Fecha limite de un tramite radicado en `fechaRadicacion`.
 *
 * Devuelve el ultimo minuto del dia de vencimiento en hora de Colombia, que es
 * lo que dice el oficio: quien tiene plazo hasta el 24 lo tiene hasta que
 * termine el 24, no hasta que empiece. Guardarlo como medianoche UTC haria que
 * el portal mostrara «23 de agosto», un dia menos del que la ley concede.
 *
 * @param {Date} fechaRadicacion Cualquier instante; se toma su dia en Colombia.
 * @param {number} dias Dias habiles de plazo.
 */
export function calcularFechaLimite(fechaRadicacion, dias) {
  return finDelDiaLocal(sumarDiasHabiles(hoyUTC(fechaRadicacion), dias))
}

/**
 * Dia calendario de un plazo, como marca UTC a medianoche.
 * Normaliza cualquier instante guardado antes de compararlo o contarlo.
 */
export const diaDelPlazo = (fecha) => (fecha ? hoyUTC(fecha) : null)

/**
 * Estado de vencimiento de un tramite, tal como lo pinta el panel.
 * @param {Date|null} fechaLimite
 * @param {Date} [referencia] Fecha contra la que se compara; por defecto, hoy.
 * @returns {{restantes:number|null, vencido:boolean, venceHoy:boolean,
 *            venceEstaSemana:boolean, etiqueta:string}}
 */
export function estadoVencimiento(fechaLimite, referencia = hoyUTC()) {
  if (!fechaLimite) {
    return {
      restantes: null,
      vencido: false,
      venceHoy: false,
      venceEstaSemana: false,
      etiqueta: 'Sin plazo asignado',
    }
  }

  // El plazo se guarda como el ultimo minuto del dia en Colombia, asi que su
  // dia calendario se lee en hora local y no en UTC: a las 23:59 del 24 en
  // Bogota son ya las 04:59 del 25 en UTC, y el plazo no vence un dia antes.
  const limite = hoyUTC(fechaLimite)
  const restantes = diasHabilesEntre(referencia, limite)

  // Las etiquetas hablan siempre de dias habiles, nunca de "ayer" o "manana":
  // un plazo que vence el lunes y se mira el viernes esta a un dia habil, no a
  // uno de calendario, y decir "manana" seria falso.
  if (restantes < 0) {
    const vencidos = Math.abs(restantes)
    return {
      restantes,
      vencido: true,
      venceHoy: false,
      venceEstaSemana: false,
      etiqueta: `Vencido hace ${vencidos} ${vencidos === 1 ? 'día hábil' : 'días hábiles'}`,
    }
  }
  if (restantes === 0) {
    return { restantes, vencido: false, venceHoy: true, venceEstaSemana: true, etiqueta: 'Vence hoy' }
  }
  return {
    restantes,
    vencido: false,
    venceHoy: false,
    venceEstaSemana: restantes <= 5,
    etiqueta: `Vence en ${restantes} ${restantes === 1 ? 'día' : 'días'}`,
  }
}
