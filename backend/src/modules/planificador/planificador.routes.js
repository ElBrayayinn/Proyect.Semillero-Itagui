/**
 * Rutas del planificador: /api/planificador
 *
 * Son públicas y sin sesión: el código del plan es la credencial. Generar
 * cuesta una matriz de tiempos, así que va con el límite de formularios.
 */

import { Router } from 'express'

import asinc from '../../shared/utils/asincrono.js'
import validar from '../../shared/middleware/validar.js'
import { limiteFormulario } from '../../shared/middleware/limites.js'
import * as controlador from './planificador.controller.js'
import * as esquemas from './planificador.validators.js'

export const rutasPlanificador = Router()

rutasPlanificador.post(
  '/generar',
  limiteFormulario,
  validar({ cuerpo: esquemas.esquemaGenerar }),
  asinc(controlador.generar),
)

rutasPlanificador.get(
  '/:codigo',
  validar({ params: esquemas.esquemaCodigo }),
  asinc(controlador.obtener),
)

rutasPlanificador.patch(
  '/:codigo',
  validar({ params: esquemas.esquemaCodigo, cuerpo: esquemas.esquemaActualizar }),
  asinc(controlador.actualizar),
)

rutasPlanificador.get(
  '/:codigo/pdf',
  validar({ params: esquemas.esquemaCodigo }),
  asinc(controlador.pdf),
)

export default rutasPlanificador
