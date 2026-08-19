/** Rutas publicas de la galeria, montadas en /api/galeria. */

import { Router } from 'express'

import asinc from '../../shared/utils/asincrono.js'
import validar from '../../shared/middleware/validar.js'
import { limiteFormulario } from '../../shared/middleware/limites.js'
import { fotosPublicas } from '../../shared/middleware/subidas.js'
import * as controlador from './galeria.controller.js'
import * as esquemas from './galeria.validators.js'

export const rutasGaleria = Router()

rutasGaleria.get('/', validar({ consulta: esquemas.esquemaListado }), asinc(controlador.listar))

rutasGaleria.get(
  '/kit-prensa',
  validar({ consulta: esquemas.esquemaListado }),
  asinc(controlador.kitPrensa),
)

rutasGaleria.get('/colecciones', asinc(controlador.colecciones))

/**
 * Envio ciudadano de fotografias. El formulario viaja como multipart, asi que
 * multer procesa los archivos antes de que zod valide los campos de texto.
 */
rutasGaleria.post(
  '/aportes',
  limiteFormulario,
  fotosPublicas.array('fotos', 10),
  validar({ cuerpo: esquemas.esquemaAporte }),
  asinc(controlador.crearAporte),
)

export default rutasGaleria
