/**
 * Rutas de las solicitudes de registro.
 *
 * Dos routers, porque son dos publicos distintos: el formulario ciudadano y la
 * consulta por radicado no piden sesion; la bandeja de verificacion, si.
 */

import { Router } from 'express'

import asinc from '../../shared/utils/asincrono.js'
import validar from '../../shared/middleware/validar.js'
import { autenticar } from '../../shared/middleware/autenticacion.js'
import { exigeCapacidad } from '../../shared/middleware/permisos.js'
import { limiteFormulario, limiteConsulta } from '../../shared/middleware/limites.js'
import { mixto } from '../../shared/middleware/subidas.js'
import * as controlador from './solicitudes.controller.js'
import * as esquemas from './solicitudes.validators.js'

/** Campos de archivo del formulario público. */
const archivos = mixto.fields([
  { name: 'fotos', maxCount: 10 },
  { name: 'camaraComercio', maxCount: 1 },
  { name: 'autorizacionImagenes', maxCount: 1 },
])

export const rutasSolicitudes = Router()

rutasSolicitudes.post(
  '/',
  limiteFormulario,
  archivos,
  validar({ cuerpo: esquemas.esquemaRadicar }),
  asinc(controlador.radicar),
)

/**
 * Consulta del estado. Por POST: el correo del solicitante no debe quedar en
 * la URL, que se registra en los logs de acceso y en el historial.
 */
rutasSolicitudes.post(
  '/consulta',
  limiteConsulta,
  validar({ cuerpo: esquemas.esquemaConsulta }),
  asinc(controlador.estadoPublico),
)

/** Bandeja del panel: /api/admin/solicitudes */
export const rutasSolicitudesAdmin = Router()

rutasSolicitudesAdmin.use(autenticar, exigeCapacidad('solicitudes.ver'))

rutasSolicitudesAdmin.get(
  '/',
  validar({ consulta: esquemas.esquemaBandeja }),
  asinc(controlador.listar),
)

rutasSolicitudesAdmin.post(
  '/asignar-lote',
  exigeCapacidad('solicitudes.verificar'),
  validar({ cuerpo: esquemas.esquemaAsignarLote }),
  asinc(controlador.asignarLote),
)

rutasSolicitudesAdmin.get(
  '/:id',
  validar({ params: esquemas.esquemaId }),
  asinc(controlador.detalle),
)

rutasSolicitudesAdmin.patch(
  '/:id/asignar',
  exigeCapacidad('solicitudes.verificar'),
  validar({ params: esquemas.esquemaId, cuerpo: esquemas.esquemaAsignar }),
  asinc(controlador.asignar),
)

rutasSolicitudesAdmin.patch(
  '/:id/verificacion',
  exigeCapacidad('solicitudes.verificar'),
  validar({ params: esquemas.esquemaId, cuerpo: esquemas.esquemaVerificacion }),
  asinc(controlador.verificacion),
)

rutasSolicitudesAdmin.post(
  '/:id/visita',
  exigeCapacidad('solicitudes.verificar'),
  validar({ params: esquemas.esquemaId, cuerpo: esquemas.esquemaVisita }),
  asinc(controlador.visita),
)

rutasSolicitudesAdmin.post(
  '/:id/aprobar',
  exigeCapacidad('solicitudes.aprobar'),
  validar({ params: esquemas.esquemaId }),
  asinc(controlador.aprobar),
)

rutasSolicitudesAdmin.post(
  '/:id/rechazar',
  exigeCapacidad('solicitudes.aprobar'),
  validar({ params: esquemas.esquemaId, cuerpo: esquemas.esquemaRechazo }),
  asinc(controlador.rechazar),
)

rutasSolicitudesAdmin.post(
  '/:id/corregir',
  exigeCapacidad('solicitudes.verificar'),
  validar({ params: esquemas.esquemaId, cuerpo: esquemas.esquemaCorreccion }),
  asinc(controlador.corregir),
)

export default rutasSolicitudes
