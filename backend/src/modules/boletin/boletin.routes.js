/** Rutas del boletin, montadas en /api/boletin. */

import { Router } from 'express'

import asinc from '../../shared/utils/asincrono.js'
import validar from '../../shared/middleware/validar.js'
import { limiteFormulario } from '../../shared/middleware/limites.js'
import * as controlador from './boletin.controller.js'
import * as esquemas from './boletin.validators.js'

export const rutasBoletin = Router()

rutasBoletin.post(
  '/suscribir',
  limiteFormulario,
  validar({ cuerpo: esquemas.esquemaSuscribir }),
  asinc(controlador.suscribir),
)

/// La baja se abre desde el correo: es GET a propósito, y no lleva limite
/// porque un enlace que falla por «demasiados intentos» es un enlace roto.
rutasBoletin.get(
  '/baja/:token',
  validar({ params: esquemas.esquemaToken }),
  asinc(controlador.baja),
)

export default rutasBoletin
