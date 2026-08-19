/** Rutas de la moderación de reseñas: /api/admin/resenas */

import { Router } from 'express'

import asinc from '../../shared/utils/asincrono.js'
import validar from '../../shared/middleware/validar.js'
import { autenticar } from '../../shared/middleware/autenticacion.js'
import { exigeCapacidad } from '../../shared/middleware/permisos.js'
import * as controlador from './resenas.admin.controller.js'
import * as esquemas from './resenas.admin.validators.js'

export const rutasResenasAdmin = Router()

rutasResenasAdmin.use(autenticar, exigeCapacidad('resenas.moderar'))

rutasResenasAdmin.get('/', validar({ consulta: esquemas.esquemaListado }), asinc(controlador.listar))

/** Antes que `/:id`. */
rutasResenasAdmin.post(
  '/moderar-lote',
  validar({ cuerpo: esquemas.esquemaLote }),
  asinc(controlador.moderarLote),
)

rutasResenasAdmin.get('/:id', validar({ params: esquemas.esquemaId }), asinc(controlador.detalle))

rutasResenasAdmin.patch(
  '/:id/moderar',
  validar({ params: esquemas.esquemaId, cuerpo: esquemas.esquemaModerar }),
  asinc(controlador.moderar),
)

rutasResenasAdmin.delete(
  '/:id',
  validar({ params: esquemas.esquemaId }),
  asinc(controlador.eliminar),
)

export default rutasResenasAdmin
