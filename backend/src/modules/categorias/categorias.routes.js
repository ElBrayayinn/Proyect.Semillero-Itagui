/** Rutas publicas de categorias, montadas en /api/categorias. */

import { Router } from 'express'

import asinc from '../../shared/utils/asincrono.js'
import * as controlador from './categorias.controller.js'

export const rutasCategorias = Router()

rutasCategorias.get('/', asinc(controlador.listar))

export default rutasCategorias
