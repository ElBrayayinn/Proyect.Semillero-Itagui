/** Rutas del resumen del panel: /api/admin */

import { Router } from 'express'

import asinc from '../../shared/utils/asincrono.js'
import { autenticar } from '../../shared/middleware/autenticacion.js'
import { exigeCapacidad } from '../../shared/middleware/permisos.js'
import * as controlador from './panel.controller.js'

export const rutasPanel = Router()

rutasPanel.use(autenticar, exigeCapacidad('panel.ver'))

rutasPanel.get('/resumen', asinc(controlador.resumen))

rutasPanel.get('/carga', asinc(controlador.carga))

export default rutasPanel
