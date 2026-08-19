/** Rutas de categorias en el panel: /api/admin/categorias */

import { Router } from 'express'

import asinc from '../../shared/utils/asincrono.js'
import validar from '../../shared/middleware/validar.js'
import { autenticar } from '../../shared/middleware/autenticacion.js'
import { exigeCapacidad } from '../../shared/middleware/permisos.js'
import * as controlador from './categorias.admin.controller.js'
import * as esquemas from './categorias.admin.validators.js'

export const rutasCategoriasAdmin = Router()

rutasCategoriasAdmin.use(autenticar, exigeCapacidad('panel.ver'))

rutasCategoriasAdmin.get(
  '/',
  validar({ consulta: esquemas.esquemaListado }),
  asinc(controlador.listar),
)

rutasCategoriasAdmin.post(
  '/',
  exigeCapacidad('categorias.escribir'),
  validar({ cuerpo: esquemas.esquemaCrear }),
  asinc(controlador.crear),
)

/** Antes que `/:id`: «orden» no es un identificador. */
rutasCategoriasAdmin.patch(
  '/orden',
  exigeCapacidad('categorias.escribir'),
  validar({ cuerpo: esquemas.esquemaOrden }),
  asinc(controlador.reordenar),
)

rutasCategoriasAdmin.get(
  '/:id',
  validar({ params: esquemas.esquemaId }),
  asinc(controlador.detalle),
)

rutasCategoriasAdmin.patch(
  '/:id',
  exigeCapacidad('categorias.escribir'),
  validar({ params: esquemas.esquemaId, cuerpo: esquemas.esquemaEditar }),
  asinc(controlador.actualizar),
)

rutasCategoriasAdmin.delete(
  '/:id',
  exigeCapacidad('categorias.escribir'),
  validar({ params: esquemas.esquemaId }),
  asinc(controlador.eliminar),
)

export default rutasCategoriasAdmin
