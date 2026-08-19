/**
 * Rutas del proxy de ArcGIS: /api/rutas
 *
 * Todo el módulo pasa por `limiteRutas` —30 peticiones por sesión y hora—
 * porque cada llamada que no viene de caché gasta créditos de verdad.
 */

import { Router } from 'express'

import asinc from '../../shared/utils/asincrono.js'
import validar from '../../shared/middleware/validar.js'
import { limiteRutas } from '../../shared/middleware/limites.js'
import * as controlador from './rutas.controller.js'
import * as esquemas from './rutas.validators.js'

export const rutasRutas = Router()

rutasRutas.use(limiteRutas)

rutasRutas.post(
  '/calcular',
  validar({ cuerpo: esquemas.esquemaCalcular }),
  asinc(controlador.calcular),
)

rutasRutas.post(
  '/recalcular',
  validar({ cuerpo: esquemas.esquemaCalcular }),
  asinc(controlador.recalcular),
)

rutasRutas.post(
  '/recorrido/:id',
  validar({ params: esquemas.esquemaId, cuerpo: esquemas.esquemaRecorrido }),
  asinc(controlador.deRecorrido),
)

rutasRutas.post(
  '/optimizar',
  validar({ cuerpo: esquemas.esquemaOptimizar }),
  asinc(controlador.optimizar),
)

rutasRutas.get('/matriz', validar({ consulta: esquemas.esquemaMatriz }), asinc(controlador.matriz))

/** El frontend confirma la llegada: cierra el par con `INICIO_RUTA`. */
rutasRutas.post(
  '/llegada',
  validar({ cuerpo: esquemas.esquemaLlegada }),
  asinc(controlador.llegada),
)

export default rutasRutas
