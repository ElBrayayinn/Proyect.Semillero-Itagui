/** Rutas de configuración del panel: /api/admin/configuracion */

import { Router } from 'express'

import asinc from '../../shared/utils/asincrono.js'
import validar from '../../shared/middleware/validar.js'
import { autenticar } from '../../shared/middleware/autenticacion.js'
import { exigeCapacidad } from '../../shared/middleware/permisos.js'
import * as controlador from './configuracion.admin.controller.js'
import { esquemaGuardar } from './configuracion.admin.validators.js'

export const rutasConfiguracionAdmin = Router()

rutasConfiguracionAdmin.use(autenticar, exigeCapacidad('configuracion.gestionar'))

rutasConfiguracionAdmin.get('/', asinc(controlador.listar))

rutasConfiguracionAdmin.patch('/', validar({ cuerpo: esquemaGuardar }), asinc(controlador.guardar))

export default rutasConfiguracionAdmin
