/**
 * Piezas de zod que se repiten en varios modulos.
 *
 * Viven aqui, y no en los validadores de un dominio, porque no son de ninguno:
 * una fecha de formulario se lee igual venga de la agenda, del planificador o
 * de un filtro de la auditoria.
 */

import { z } from 'zod'

import { interpretarFecha } from './fechas.js'

/**
 * Fecha de formulario, leida en horario de Colombia.
 *
 * `2026-08-29` es el dia 29 completo, no las siete de la tarde del 28. Ver
 * `interpretarFecha`: es el error que se cuela en cuanto alguien usa
 * `z.coerce.date()` con una fecha sin hora.
 */
export const fechaLocal = z.preprocess(
  (valor) => (valor === undefined || valor === null || valor === '' ? valor : interpretarFecha(valor)),
  z.date({ errorMap: () => ({ message: 'Esa fecha no es válida' }) }),
)

export const fechaLocalOpcional = fechaLocal.optional()

export const fechaLocalNullable = fechaLocal.optional().nullable()
