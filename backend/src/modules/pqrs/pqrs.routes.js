/**
 * Rutas de PQRS.
 *
 * Formulario ciudadano y consulta por radicado sin sesion; bandeja, respuesta
 * y traslado, con sesion y con la capacidad correspondiente.
 */

import { Router } from 'express'

import asinc from '../../shared/utils/asincrono.js'
import validar from '../../shared/middleware/validar.js'
import { autenticar } from '../../shared/middleware/autenticacion.js'
import { exigeCapacidad } from '../../shared/middleware/permisos.js'
import { limiteFormulario, limiteConsulta } from '../../shared/middleware/limites.js'
import { adjuntosPqrs } from '../../shared/middleware/subidas.js'
import * as controlador from './pqrs.controller.js'
import * as esquemas from './pqrs.validators.js'

export const rutasPqrs = Router()

rutasPqrs.post(
  '/',
  limiteFormulario,
  adjuntosPqrs.array('adjuntos', 5),
  validar({ cuerpo: esquemas.esquemaRadicar }),
  asinc(controlador.radicar),
)

/**
 * Consulta del estado. Va por POST y no por GET porque el correo del
 * ciudadano viaja en la petición: en la URL acabaría escrito en los registros
 * de acceso del servidor y en el historial del navegador.
 */
rutasPqrs.post(
  '/consulta',
  limiteConsulta,
  validar({ cuerpo: esquemas.esquemaConsulta }),
  asinc(controlador.estadoPublico),
)

/** Bandeja del panel: /api/admin/pqrs */
export const rutasPqrsAdmin = Router()

rutasPqrsAdmin.use(autenticar, exigeCapacidad('pqrs.ver'))

rutasPqrsAdmin.get('/', validar({ consulta: esquemas.esquemaBandeja }), asinc(controlador.listar))

rutasPqrsAdmin.get(
  '/plantillas',
  validar({ consulta: esquemas.esquemaPlantillas }),
  asinc(controlador.plantillas),
)

rutasPqrsAdmin.get(
  '/informe-mensual',
  validar({ consulta: esquemas.esquemaInforme }),
  asinc(controlador.informeMensual),
)

rutasPqrsAdmin.get('/:id', validar({ params: esquemas.esquemaId }), asinc(controlador.detalle))

rutasPqrsAdmin.patch(
  '/:id/asignar',
  exigeCapacidad('pqrs.responder'),
  validar({ params: esquemas.esquemaId, cuerpo: esquemas.esquemaAsignar }),
  asinc(controlador.asignar),
)

rutasPqrsAdmin.post(
  '/:id/responder',
  exigeCapacidad('pqrs.responder'),
  validar({ params: esquemas.esquemaId, cuerpo: esquemas.esquemaResponder }),
  asinc(controlador.responder),
)

rutasPqrsAdmin.post(
  '/:id/trasladar',
  exigeCapacidad('pqrs.responder'),
  validar({ params: esquemas.esquemaId, cuerpo: esquemas.esquemaTrasladar }),
  asinc(controlador.trasladar),
)

export default rutasPqrs
