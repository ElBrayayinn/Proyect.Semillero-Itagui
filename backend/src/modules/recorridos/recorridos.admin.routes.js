/** Rutas del editor de recorridos: /api/admin/recorridos */

import { Router } from 'express'

import asinc from '../../shared/utils/asincrono.js'
import validar from '../../shared/middleware/validar.js'
import { autenticar } from '../../shared/middleware/autenticacion.js'
import { exigeCapacidad } from '../../shared/middleware/permisos.js'
import * as controlador from './recorridos.admin.controller.js'
import * as esquemas from './recorridos.admin.validators.js'

export const rutasRecorridosAdmin = Router()

rutasRecorridosAdmin.use(autenticar, exigeCapacidad('panel.ver'))

rutasRecorridosAdmin.get(
  '/',
  validar({ consulta: esquemas.esquemaListado }),
  asinc(controlador.listar),
)

rutasRecorridosAdmin.post(
  '/',
  exigeCapacidad('recorridos.escribir'),
  validar({ cuerpo: esquemas.esquemaCrear }),
  asinc(controlador.crear),
)

rutasRecorridosAdmin.get('/:id', validar({ params: esquemas.esquemaId }), asinc(controlador.detalle))

rutasRecorridosAdmin.patch(
  '/:id',
  exigeCapacidad('recorridos.escribir'),
  validar({ params: esquemas.esquemaId, cuerpo: esquemas.esquemaEditar }),
  asinc(controlador.actualizar),
)

rutasRecorridosAdmin.delete(
  '/:id',
  exigeCapacidad('recorridos.publicar'),
  validar({ params: esquemas.esquemaId }),
  asinc(controlador.eliminar),
)

/** Reordenamiento de paradas por arrastre. */
rutasRecorridosAdmin.patch(
  '/:id/paradas',
  exigeCapacidad('recorridos.escribir'),
  validar({ params: esquemas.esquemaId, cuerpo: esquemas.esquemaParadas }),
  asinc(controlador.guardarParadas),
)

rutasRecorridosAdmin.get(
  '/:id/calculo',
  validar({ params: esquemas.esquemaId }),
  asinc(controlador.calculo),
)

rutasRecorridosAdmin.patch(
  '/:id/estado',
  exigeCapacidad('recorridos.publicar'),
  validar({ params: esquemas.esquemaId, cuerpo: esquemas.esquemaEstado }),
  asinc(controlador.cambiarEstado),
)

export default rutasRecorridosAdmin
