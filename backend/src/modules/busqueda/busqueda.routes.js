/** Rutas del buscador, montadas en /api/buscar. */

import { Router } from 'express'

import asinc from '../../shared/utils/asincrono.js'
import validar from '../../shared/middleware/validar.js'
import * as controlador from './busqueda.controller.js'
import * as esquemas from './busqueda.validators.js'

export const rutasBusqueda = Router()

/// Antes de la raiz no hace falta, pero el orden deja claro que son rutas fijas.
rutasBusqueda.get(
  '/sugerencias',
  validar({ consulta: esquemas.esquemaSugerencias }),
  asinc(controlador.sugerencias),
)

rutasBusqueda.get(
  '/populares',
  validar({ consulta: esquemas.esquemaPopulares }),
  asinc(controlador.populares),
)

rutasBusqueda.get('/', validar({ consulta: esquemas.esquemaBuscar }), asinc(controlador.buscar))

export default rutasBusqueda
