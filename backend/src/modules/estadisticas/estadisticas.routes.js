/** Rutas de estadísticas: /api/admin/estadisticas */

import { Router } from 'express'

import asinc from '../../shared/utils/asincrono.js'
import validar from '../../shared/middleware/validar.js'
import { autenticar } from '../../shared/middleware/autenticacion.js'
import { exigeCapacidad } from '../../shared/middleware/permisos.js'
import * as controlador from './estadisticas.controller.js'
import * as esquemas from './estadisticas.validators.js'

export const rutasEstadisticas = Router()

rutasEstadisticas.use(autenticar, exigeCapacidad('estadisticas.ver'))

rutasEstadisticas.get('/', validar({ consulta: esquemas.esquemaPanel }), asinc(controlador.panel))

rutasEstadisticas.get('/comparativo', asinc(controlador.comparativo))

rutasEstadisticas.get(
  '/sin-resultado',
  validar({ consulta: esquemas.esquemaSinResultado }),
  asinc(controlador.sinResultado),
)

export default rutasEstadisticas
