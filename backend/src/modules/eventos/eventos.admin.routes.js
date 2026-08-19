/** Rutas del editor de la agenda: /api/admin/eventos */

import { Router } from 'express'

import asinc from '../../shared/utils/asincrono.js'
import validar from '../../shared/middleware/validar.js'
import { autenticar } from '../../shared/middleware/autenticacion.js'
import { exigeCapacidad } from '../../shared/middleware/permisos.js'
import * as controlador from './eventos.admin.controller.js'
import * as esquemas from './eventos.admin.validators.js'

export const rutasEventosAdmin = Router()

rutasEventosAdmin.use(autenticar, exigeCapacidad('panel.ver'))

rutasEventosAdmin.get('/', validar({ consulta: esquemas.esquemaListado }), asinc(controlador.listar))

rutasEventosAdmin.post(
  '/',
  exigeCapacidad('eventos.escribir'),
  validar({ cuerpo: esquemas.esquemaCrear }),
  asinc(controlador.crear),
)

rutasEventosAdmin.get('/:id', validar({ params: esquemas.esquemaId }), asinc(controlador.detalle))

rutasEventosAdmin.patch(
  '/:id',
  exigeCapacidad('eventos.escribir'),
  validar({ params: esquemas.esquemaId, cuerpo: esquemas.esquemaEditar }),
  asinc(controlador.actualizar),
)

rutasEventosAdmin.delete(
  '/:id',
  exigeCapacidad('eventos.publicar'),
  validar({ params: esquemas.esquemaId }),
  asinc(controlador.eliminar),
)

rutasEventosAdmin.patch(
  '/:id/estado',
  exigeCapacidad('eventos.publicar'),
  validar({ params: esquemas.esquemaId, cuerpo: esquemas.esquemaEstado }),
  asinc(controlador.cambiarEstado),
)

rutasEventosAdmin.post(
  '/:id/programar',
  exigeCapacidad('eventos.publicar'),
  validar({ params: esquemas.esquemaId, cuerpo: esquemas.esquemaProgramar }),
  asinc(controlador.programar),
)

rutasEventosAdmin.get(
  '/:id/prepublicacion',
  validar({ params: esquemas.esquemaId }),
  asinc(controlador.prepublicacion),
)

export default rutasEventosAdmin
