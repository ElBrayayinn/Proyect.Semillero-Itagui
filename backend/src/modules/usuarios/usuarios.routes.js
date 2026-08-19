/** Rutas de las cuentas del panel: /api/admin/usuarios */

import { Router } from 'express'

import asinc from '../../shared/utils/asincrono.js'
import validar from '../../shared/middleware/validar.js'
import { autenticar } from '../../shared/middleware/autenticacion.js'
import { exigeCapacidad } from '../../shared/middleware/permisos.js'
import * as controlador from './usuarios.controller.js'
import * as esquemas from './usuarios.validators.js'

export const rutasUsuarios = Router()

/// Todo el modulo es de administracion: no hay lectura para otros roles.
rutasUsuarios.use(autenticar, exigeCapacidad('usuarios.gestionar'))

rutasUsuarios.get('/', validar({ consulta: esquemas.esquemaListado }), asinc(controlador.listar))

rutasUsuarios.post('/', validar({ cuerpo: esquemas.esquemaCrear }), asinc(controlador.crear))

rutasUsuarios.get('/:id', validar({ params: esquemas.esquemaId }), asinc(controlador.detalle))

rutasUsuarios.patch(
  '/:id',
  validar({ params: esquemas.esquemaId, cuerpo: esquemas.esquemaEditar }),
  asinc(controlador.actualizar),
)

rutasUsuarios.patch(
  '/:id/activo',
  validar({ params: esquemas.esquemaId, cuerpo: esquemas.esquemaActivo }),
  asinc(controlador.cambiarActivo),
)

rutasUsuarios.post(
  '/:id/reinvitar',
  validar({ params: esquemas.esquemaId }),
  asinc(controlador.reinvitar),
)

export default rutasUsuarios
