/** Rutas de la moderación de aportes: /api/admin/aportes */

import { Router } from 'express'

import asinc from '../../shared/utils/asincrono.js'
import validar from '../../shared/middleware/validar.js'
import { autenticar } from '../../shared/middleware/autenticacion.js'
import { exigeCapacidad } from '../../shared/middleware/permisos.js'
import * as controlador from './galeria.admin.controller.js'
import * as esquemas from './galeria.admin.validators.js'

export const rutasAportesAdmin = Router()

rutasAportesAdmin.use(autenticar, exigeCapacidad('resenas.moderar'))

rutasAportesAdmin.get('/', validar({ consulta: esquemas.esquemaListado }), asinc(controlador.listar))

rutasAportesAdmin.get('/:id', validar({ params: esquemas.esquemaId }), asinc(controlador.detalle))

rutasAportesAdmin.post(
  '/:id/aprobar',
  validar({ params: esquemas.esquemaId, cuerpo: esquemas.esquemaAprobar }),
  asinc(controlador.aprobar),
)

rutasAportesAdmin.post(
  '/:id/rechazar',
  validar({ params: esquemas.esquemaId, cuerpo: esquemas.esquemaRechazar }),
  asinc(controlador.rechazar),
)

export default rutasAportesAdmin
