/**
 * Rutas de resenas. Se montan bajo `/api/sitios/:slug/resenas`, porque una
 * resena no existe sin su sitio.
 */

import { Router } from 'express'

import asinc from '../../shared/utils/asincrono.js'
import validar from '../../shared/middleware/validar.js'
import { limiteFormulario } from '../../shared/middleware/limites.js'
import * as controlador from './resenas.controller.js'
import * as esquemas from './resenas.validators.js'

/// `mergeParams` para recibir el :slug del router de sitios.
export const rutasResenasDeSitio = Router({ mergeParams: true })

rutasResenasDeSitio.get(
  '/',
  validar({ consulta: esquemas.esquemaListado }),
  asinc(controlador.listar),
)

rutasResenasDeSitio.post(
  '/',
  limiteFormulario,
  validar({ cuerpo: esquemas.esquemaCrear }),
  asinc(controlador.crear),
)

export default rutasResenasDeSitio
