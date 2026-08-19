/** Rutas de autenticacion, montadas en /api/auth. */

import { Router } from 'express'

import asinc from '../../shared/utils/asincrono.js'
import validar from '../../shared/middleware/validar.js'
import { autenticar, autenticarOpcional } from '../../shared/middleware/autenticacion.js'
import { limiteLogin, limiteRecuperacion } from '../../shared/middleware/limites.js'
import * as controlador from './auth.controller.js'
import * as esquemas from './auth.validators.js'

export const rutasAuth = Router()

rutasAuth.post(
  '/login',
  limiteLogin,
  validar({ cuerpo: esquemas.esquemaLogin }),
  asinc(controlador.login),
)

rutasAuth.post('/refresh', asinc(controlador.refrescar))

/**
 * El cierre de sesion no exige token de acceso valido —quien tiene la sesion
 * vencida tambien debe poder salir—, pero si lo trae, la bitacora anota quien
 * cerro.
 */
rutasAuth.post('/logout', autenticarOpcional, asinc(controlador.logout))

rutasAuth.post(
  '/recuperar',
  limiteRecuperacion,
  validar({ cuerpo: esquemas.esquemaRecuperar }),
  asinc(controlador.recuperar),
)

rutasAuth.post(
  '/restablecer',
  validar({ cuerpo: esquemas.esquemaRestablecer }),
  asinc(controlador.restablecer),
)

rutasAuth.post(
  '/aceptar-invitacion',
  validar({ cuerpo: esquemas.esquemaAceptarInvitacion }),
  asinc(controlador.aceptarInvitacion),
)

rutasAuth.get('/yo', autenticar, controlador.yo)

rutasAuth.post(
  '/cambiar-contrasena',
  autenticar,
  validar({ cuerpo: esquemas.esquemaCambiarContrasena }),
  asinc(controlador.cambiarContrasena),
)

export default rutasAuth
