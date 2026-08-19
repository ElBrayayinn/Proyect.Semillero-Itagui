/** Rutas de la portada: /api/portada */

import { Router } from 'express'

import asinc from '../../shared/utils/asincrono.js'
import * as controlador from './portada.controller.js'

export const rutasPortada = Router()
rutasPortada.get('/', asinc(controlador.portada))

export default rutasPortada
