/** Rutas del contenido editorial: /api/conoce y /api/pie-de-pagina. */

import { Router } from 'express'

import asinc from '../../shared/utils/asincrono.js'
import * as controlador from './conoce.controller.js'

export const rutasConoce = Router()
rutasConoce.get('/', asinc(controlador.conoce))

export const rutasPieDePagina = Router()
rutasPieDePagina.get('/', asinc(controlador.pieDePagina))

export default rutasConoce
