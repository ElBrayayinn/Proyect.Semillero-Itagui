/** Rutas de las plantillas de respuesta: /api/admin/plantillas */

import { Router } from 'express'

import asinc from '../../shared/utils/asincrono.js'
import validar from '../../shared/middleware/validar.js'
import { autenticar } from '../../shared/middleware/autenticacion.js'
import { exigeCapacidad } from '../../shared/middleware/permisos.js'
import * as controlador from './plantillas.controller.js'
import * as esquemas from './plantillas.validators.js'

export const rutasPlantillas = Router()

rutasPlantillas.use(autenticar, exigeCapacidad('pqrs.ver'))

rutasPlantillas.get('/', validar({ consulta: esquemas.esquemaListado }), asinc(controlador.listar))

rutasPlantillas.post(
  '/',
  exigeCapacidad('pqrs.responder'),
  validar({ cuerpo: esquemas.esquemaCrear }),
  asinc(controlador.crear),
)

rutasPlantillas.get('/:id', validar({ params: esquemas.esquemaId }), asinc(controlador.detalle))

rutasPlantillas.patch(
  '/:id',
  exigeCapacidad('pqrs.responder'),
  validar({ params: esquemas.esquemaId, cuerpo: esquemas.esquemaEditar }),
  asinc(controlador.actualizar),
)

rutasPlantillas.delete(
  '/:id',
  exigeCapacidad('pqrs.responder'),
  validar({ params: esquemas.esquemaId }),
  asinc(controlador.eliminar),
)

export default rutasPlantillas
