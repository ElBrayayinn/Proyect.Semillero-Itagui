/**
 * Reglas de la autenticacion del panel.
 *
 * Decisiones que toma este service:
 *  · La contrasena se cifra con bcrypt de 12 rondas.
 *  · El acceso dura 15 minutos; el refresco vive en cookie httpOnly y ademas
 *    queda registrado como hash en `sesiones_refresco`, para poder cerrar
 *    sesion del lado del servidor.
 *  · Cada refresco rota el token: el anterior queda revocado. Si alguien
 *    reutiliza un refresco ya usado, se cierran todas las sesiones de esa
 *    cuenta, porque significa que el token se copio.
 *  · Ni el login ni la recuperacion revelan si un correo existe.
 */

import bcrypt from 'bcryptjs'

import config from '../../config/index.js'
import { ErrorNoAutenticado, ErrorReglaDeNegocio } from '../../shared/errors/index.js'
import { firmarAcceso, firmarRefresco, verificarRefresco, tokenAleatorio, huella } from '../../shared/lib/jwt.js'
import { capacidadesDe } from '../../shared/lib/permisos.js'
import { registrar } from '../../shared/lib/auditoria.js'
import { enviarPlantilla } from '../../shared/lib/correo.js'
import { recuperarContrasena } from '../../shared/lib/plantillas-correo.js'
import logger from '../../shared/lib/logger.js'
import * as repositorio from './auth.repository.js'

const RONDAS = 12
const VIDA_RECUPERACION_MS = 60 * 60 * 1000 // 1 hora

/** Cifra una contrasena. Lo usa tambien el modulo de usuarios. */
export const cifrar = (contrasena) => bcrypt.hash(contrasena, RONDAS)

/** Datos de la cuenta que se devuelven al frontend, con sus capacidades. */
export function perfilPublico(usuario) {
  return {
    id: usuario.id,
    nombreCompleto: usuario.nombreCompleto,
    correo: usuario.correo,
    rol: usuario.rol,
    dependencia: usuario.dependencia,
    ultimoAcceso: usuario.ultimoAcceso,
    /// El frontend pinta el menu con esto; la verdad sigue estando en el service.
    capacidades: capacidadesDe(usuario.rol),
  }
}

/** Crea la sesion de refresco y devuelve el par de tokens. */
async function emitirTokens(usuario) {
  const jti = tokenAleatorio(16)
  const refresco = firmarRefresco(usuario, jti)

  await repositorio.crearSesion({
    usuarioId: usuario.id,
    hashToken: huella(refresco),
    expira: new Date(Date.now() + config.jwt.refrescoExpiraDias * 24 * 60 * 60 * 1000),
  })

  return { acceso: firmarAcceso(usuario), refresco }
}

/**
 * Inicia sesion.
 * @param {{correo:string, contrasena:string, ip?:string}} datos
 */
export async function iniciarSesion({ correo, contrasena, ip = null }) {
  const generico = new ErrorNoAutenticado(
    'Correo o contraseña incorrectos',
    'CREDENCIALES_INVALIDAS',
  )

  const usuario = await repositorio.buscarPorCorreo(correo)
  /// Se compara igual contra un hash ficticio para no delatar por el tiempo de
  /// respuesta si el correo existe o no.
  const hash = usuario?.hashContrasena ?? '$2a$12$invalidoinvalidoinvalidoinvalidoinvalidoinvalidoinvalid'
  const coincide = await bcrypt.compare(contrasena, hash)

  if (!usuario || !usuario.hashContrasena || !coincide) throw generico
  if (!usuario.activo) {
    throw new ErrorNoAutenticado(
      'Tu cuenta está desactivada. Habla con el administrador del portal',
      'CUENTA_INACTIVA',
    )
  }

  const tokens = await emitirTokens(usuario)
  await repositorio.marcarAcceso(usuario.id)
  await registrar({ usuarioId: usuario.id, accion: 'iniciar-sesion', entidad: 'usuario', entidadId: usuario.id, ip })

  return { usuario: perfilPublico(usuario), ...tokens }
}

/**
 * Rota el token de refresco.
 * @param {string} token Refresco recibido en la cookie.
 */
export async function refrescar(token) {
  if (!token) throw new ErrorNoAutenticado('No hay sesión que refrescar')

  const carga = verificarRefresco(token)
  const sesion = await repositorio.buscarSesionVigente(huella(token))

  if (!sesion) {
    // La firma es valida pero la sesion no esta viva: o ya se cerro, o el token
    // se esta reutilizando. En ambos casos se cierra todo por precaucion.
    await repositorio.revocarSesionesDe(Number(carga.sub))
    logger.aviso('Refresco reutilizado o revocado', { usuarioId: carga.sub })
    throw new ErrorNoAutenticado('Tu sesión expiró. Inicia sesión de nuevo', 'SESION_EXPIRADA')
  }

  if (!sesion.usuario.activo) {
    await repositorio.revocarSesionesDe(sesion.usuarioId)
    throw new ErrorNoAutenticado('Tu cuenta ya no está activa', 'CUENTA_INACTIVA')
  }

  await repositorio.revocarSesion(sesion.id)
  const tokens = await emitirTokens(sesion.usuario)

  return { usuario: perfilPublico(sesion.usuario), ...tokens }
}

/** Cierra la sesion asociada al refresco recibido. */
export async function cerrarSesion(token, usuarioId = null, ip = null) {
  if (token) {
    const sesion = await repositorio.buscarSesionVigente(huella(token))
    if (sesion) await repositorio.revocarSesion(sesion.id)
  }
  if (usuarioId) {
    await registrar({ usuarioId, accion: 'cerrar-sesion', entidad: 'usuario', entidadId: usuarioId, ip })
  }
  return { cerrada: true }
}

/**
 * Envia el enlace de recuperacion.
 *
 * Responde lo mismo exista o no la cuenta: el formulario publico no puede
 * servir para averiguar quien trabaja en la dependencia.
 */
export async function solicitarRecuperacion(correo) {
  const usuario = await repositorio.buscarPorCorreo(correo)

  if (usuario?.activo) {
    const token = tokenAleatorio()
    await repositorio.actualizar(usuario.id, {
      recuperacionToken: token,
      recuperacionExpira: new Date(Date.now() + VIDA_RECUPERACION_MS),
    })
    await enviarPlantilla(
      usuario.correo,
      recuperarContrasena({ nombre: usuario.nombreCompleto.split(' ')[0], token }),
    )
  }

  return {
    mensaje: 'Si el correo corresponde a una cuenta del panel, te enviamos el enlace para restablecer la contraseña',
  }
}

/** Restablece la contrasena con el token del correo. */
export async function restablecer({ token, contrasena }) {
  const usuario = await repositorio.buscarPorTokenRecuperacion(token)

  if (!usuario || !usuario.recuperacionExpira || usuario.recuperacionExpira < new Date()) {
    throw new ErrorReglaDeNegocio(
      'El enlace venció o ya se usó. Solicita uno nuevo',
      null,
      'TOKEN_VENCIDO',
    )
  }

  await repositorio.actualizar(usuario.id, {
    hashContrasena: await cifrar(contrasena),
    recuperacionToken: null,
    recuperacionExpira: null,
  })
  /// Cambiar la contrasena cierra las sesiones abiertas en otros equipos.
  await repositorio.revocarSesionesDe(usuario.id)
  await registrar({ usuarioId: usuario.id, accion: 'restablecer-contrasena', entidad: 'usuario', entidadId: usuario.id })

  return { mensaje: 'Tu contraseña quedó actualizada. Ya puedes iniciar sesión' }
}

/** Activa una cuenta invitada definiendo su contrasena. */
export async function aceptarInvitacion({ token, contrasena }) {
  const usuario = await repositorio.buscarPorTokenInvitacion(token)

  if (!usuario || !usuario.invitacionExpira || usuario.invitacionExpira < new Date()) {
    throw new ErrorReglaDeNegocio(
      'La invitación venció o ya se usó. Pide otra al administrador del portal',
      null,
      'INVITACION_VENCIDA',
    )
  }

  const activada = await repositorio.actualizar(usuario.id, {
    hashContrasena: await cifrar(contrasena),
    invitacionToken: null,
    invitacionExpira: null,
    activo: true,
  })

  await registrar({ usuarioId: usuario.id, accion: 'aceptar-invitacion', entidad: 'usuario', entidadId: usuario.id })
  const tokens = await emitirTokens(activada)

  return { usuario: perfilPublico(activada), ...tokens }
}

/** Cambio de contrasena desde el panel, con la actual como prueba. */
export async function cambiarContrasena(usuarioSesion, { contrasenaActual, contrasenaNueva }) {
  const usuario = await repositorio.buscarPorId(usuarioSesion.id)
  const coincide = usuario?.hashContrasena
    ? await bcrypt.compare(contrasenaActual, usuario.hashContrasena)
    : false

  if (!coincide) {
    throw new ErrorReglaDeNegocio('La contraseña actual no coincide', {
      contrasenaActual: 'No coincide con tu contraseña actual',
    })
  }
  if (contrasenaActual === contrasenaNueva) {
    throw new ErrorReglaDeNegocio('La contraseña nueva debe ser distinta de la actual', {
      contrasenaNueva: 'Elige una contraseña distinta',
    })
  }

  await repositorio.actualizar(usuario.id, { hashContrasena: await cifrar(contrasenaNueva) })
  await repositorio.revocarSesionesDe(usuario.id)
  await registrar({ usuarioId: usuario.id, accion: 'cambiar-contrasena', entidad: 'usuario', entidadId: usuario.id })

  return { mensaje: 'Contraseña actualizada. Vuelve a iniciar sesión en tus otros dispositivos' }
}

/** Perfil de la sesion en curso. */
export const yo = (usuario) => perfilPublico(usuario)

/** Higiene periodica de sesiones vencidas. */
export const purgarSesiones = () => repositorio.purgarSesionesVencidas()
