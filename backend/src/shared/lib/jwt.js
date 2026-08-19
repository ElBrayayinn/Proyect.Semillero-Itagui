/**
 * Firma y verificacion de tokens.
 *
 * El acceso viaja en la cabecera Authorization y dura 15 minutos. El refresco
 * viaja en cookie httpOnly, dura dias y ademas queda guardado en la tabla
 * `sesiones_refresco` como hash, para poder cerrar sesion del lado del
 * servidor. Nunca se guarda el token en claro.
 */

import crypto from 'node:crypto'
import jwt from 'jsonwebtoken'

import config from '../../config/index.js'
import { ErrorNoAutenticado } from '../errors/index.js'

const EMISOR = 'turismo-itagui'

/**
 * Token de acceso.
 * @param {{id:number, rol:string, correo:string, nombreCompleto:string}} usuario
 */
export function firmarAcceso(usuario) {
  return jwt.sign(
    { sub: String(usuario.id), rol: usuario.rol, correo: usuario.correo },
    config.jwt.secreto,
    { expiresIn: config.jwt.expira, issuer: EMISOR },
  )
}

/** Token de refresco. `jti` enlaza el token con su fila en la tabla de sesiones. */
export function firmarRefresco(usuario, jti) {
  return jwt.sign({ sub: String(usuario.id), jti }, config.jwt.secretoRefresco, {
    expiresIn: `${config.jwt.refrescoExpiraDias}d`,
    issuer: EMISOR,
  })
}

function verificar(token, secreto, mensaje) {
  try {
    return jwt.verify(token, secreto, { issuer: EMISOR })
  } catch (error) {
    const expirado = error?.name === 'TokenExpiredError'
    throw new ErrorNoAutenticado(
      expirado ? 'Tu sesión expiró. Inicia sesión de nuevo' : mensaje,
      expirado ? 'SESION_EXPIRADA' : 'TOKEN_INVALIDO',
    )
  }
}

export const verificarAcceso = (token) =>
  verificar(token, config.jwt.secreto, 'La sesión no es válida')

export const verificarRefresco = (token) =>
  verificar(token, config.jwt.secretoRefresco, 'La sesión no es válida')

/** Token opaco para invitaciones y recuperacion de contrasena. */
export const tokenAleatorio = (bytes = 32) => crypto.randomBytes(bytes).toString('hex')

/** Huella de un token, para guardarlo sin poder reconstruirlo. */
export const huella = (token) => crypto.createHash('sha256').update(token).digest('hex')

/** Nombre e identidad de la cookie de refresco. */
export const COOKIE_REFRESCO = 'turismo_refresco'

/** Opciones de la cookie httpOnly del refresco. */
export function opcionesCookie() {
  return {
    httpOnly: true,
    secure: config.esProduccion,
    sameSite: config.esProduccion ? 'strict' : 'lax',
    path: '/api/auth',
    maxAge: config.jwt.refrescoExpiraDias * 24 * 60 * 60 * 1000,
  }
}
