/** Rutas publicas de recorridos, montadas en /api/recorridos. */

import { Router } from 'express'

import asinc from '../../shared/utils/asincrono.js'
import validar from '../../shared/middleware/validar.js'
import * as controlador from './recorridos.controller.js'
import * as esquemas from './recorridos.validators.js'

export const rutasRecorridos = Router()

rutasRecorridos.get('/', validar({ consulta: esquemas.esquemaListado }), asinc(controlador.listar))

rutasRecorridos.get('/:slug', validar({ params: esquemas.esquemaSlug }), asinc(controlador.ficha))

export default rutasRecorridos
