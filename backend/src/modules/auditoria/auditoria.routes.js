/** Rutas de auditoría: /api/admin/auditoria */

import { Router } from 'express'

import asinc from '../../shared/utils/asincrono.js'
import validar from '../../shared/middleware/validar.js'
import { autenticar } from '../../shared/middleware/autenticacion.js'
import { exigeCapacidad } from '../../shared/middleware/permisos.js'
import * as controlador from './auditoria.controller.js'
import { esquemaListado } from './auditoria.validators.js'

export const rutasAuditoria = Router()

rutasAuditoria.use(autenticar, exigeCapacidad('auditoria.ver'))

rutasAuditoria.get('/', validar({ consulta: esquemaListado }), asinc(controlador.listar))

export default rutasAuditoria
