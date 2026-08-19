/** Rutas del editor de sitios: /api/admin/sitios */

import { Router } from 'express'

import asinc from '../../shared/utils/asincrono.js'
import validar from '../../shared/middleware/validar.js'
import { autenticar } from '../../shared/middleware/autenticacion.js'
import { exigeCapacidad } from '../../shared/middleware/permisos.js'
import * as controlador from './sitios.admin.controller.js'
import * as esquemas from './sitios.admin.validators.js'

export const rutasSitiosAdmin = Router()

rutasSitiosAdmin.use(autenticar, exigeCapacidad('panel.ver'))

rutasSitiosAdmin.get('/', validar({ consulta: esquemas.esquemaListado }), asinc(controlador.listar))

rutasSitiosAdmin.post(
  '/',
  exigeCapacidad('sitios.escribir'),
  validar({ cuerpo: esquemas.esquemaCrear }),
  asinc(controlador.crear),
)

rutasSitiosAdmin.get('/:id', validar({ params: esquemas.esquemaId }), asinc(controlador.detalle))

rutasSitiosAdmin.patch(
  '/:id',
  exigeCapacidad('sitios.escribir'),
  validar({ params: esquemas.esquemaId, cuerpo: esquemas.esquemaEditar }),
  asinc(controlador.actualizar),
)

rutasSitiosAdmin.delete(
  '/:id',
  exigeCapacidad('sitios.publicar'),
  validar({ params: esquemas.esquemaId }),
  asinc(controlador.eliminar),
)

/** Publicar, despublicar o archivar. Capacidad propia, endpoint propio. */
rutasSitiosAdmin.patch(
  '/:id/estado',
  exigeCapacidad('sitios.publicar'),
  validar({ params: esquemas.esquemaId, cuerpo: esquemas.esquemaEstado }),
  asinc(controlador.cambiarEstado),
)

rutasSitiosAdmin.get(
  '/:id/versiones',
  validar({ params: esquemas.esquemaId }),
  asinc(controlador.versiones),
)

rutasSitiosAdmin.post(
  '/:id/versiones/:version/restaurar',
  exigeCapacidad('sitios.escribir'),
  validar({ params: esquemas.esquemaVersion }),
  asinc(controlador.restaurar),
)

rutasSitiosAdmin.get(
  '/:id/calidad',
  validar({ params: esquemas.esquemaId }),
  asinc(controlador.calidad),
)

rutasSitiosAdmin.post(
  '/:id/traducciones',
  exigeCapacidad('sitios.traducir'),
  validar({ params: esquemas.esquemaId, cuerpo: esquemas.esquemaTraduccion }),
  asinc(controlador.traducir),
)

export default rutasSitiosAdmin
