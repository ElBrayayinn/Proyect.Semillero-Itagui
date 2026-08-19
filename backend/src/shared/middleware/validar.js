/**
 * Validacion con zod del cuerpo, los parametros y la consulta.
 *
 * Lo validado queda en `req.validado`, nunca sobre `req.body`: asi el
 * controlador solo puede leer datos que pasaron por un esquema, y un campo
 * que nadie declaro no llega al service por descuido.
 */

import { ZodError } from 'zod'

import { ErrorValidacion } from '../errors/index.js'
import { detallesDeZod } from './errores.js'

/**
 * @param {{cuerpo?:import('zod').ZodTypeAny, params?:import('zod').ZodTypeAny,
 *          consulta?:import('zod').ZodTypeAny}} esquemas
 */
export function validar(esquemas = {}) {
  return (req, _res, next) => {
    try {
      req.validado = {
        cuerpo: esquemas.cuerpo ? esquemas.cuerpo.parse(req.body ?? {}) : (req.body ?? {}),
        params: esquemas.params ? esquemas.params.parse(req.params ?? {}) : (req.params ?? {}),
        consulta: esquemas.consulta ? esquemas.consulta.parse(req.query ?? {}) : (req.query ?? {}),
      }
      next()
    } catch (error) {
      if (error instanceof ZodError) next(new ErrorValidacion(detallesDeZod(error)))
      else next(error)
    }
  }
}

export default validar
