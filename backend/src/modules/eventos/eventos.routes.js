/** Rutas publicas de la agenda, montadas en /api/eventos. */

import { Router } from 'express'

import asinc from '../../shared/utils/asincrono.js'
import validar from '../../shared/middleware/validar.js'
import * as controlador from './eventos.controller.js'
import * as esquemas from './eventos.validators.js'

export const rutasEventos = Router()

rutasEventos.get('/', validar({ consulta: esquemas.esquemaListado }), asinc(controlador.listar))

rutasEventos.get('/:slug', validar({ params: esquemas.esquemaSlug }), asinc(controlador.ficha))

/** «Añadir al calendario» de la ficha del evento. */
rutasEventos.get(
  '/:slug/ics',
  validar({ params: esquemas.esquemaSlug }),
  asinc(controlador.calendario),
)

export default rutasEventos
