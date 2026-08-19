/**
 * Autenticacion por JWT.
 *
 * El token de acceso llega en `Authorization: Bearer <token>`. Se verifica la
 * firma y despues se lee la cuenta en la base: si a alguien le desactivan el
 * usuario, deja de entrar en la siguiente peticion y no dentro de quince
 * minutos, cuando expire el token que ya tenia.
 */

import { verificarAcceso } from '../lib/jwt.js'
import { ErrorNoAutenticado } from '../errors/index.js'
import { buscarActivoPorId } from '../../modules/auth/auth.repository.js'

function tokenDeCabecera(req) {
  const cabecera = req.headers.authorization ?? ''
  const [tipo, token] = cabecera.split(' ')
  if (tipo?.toLowerCase() !== 'bearer' || !token) return null
  return token.trim()
}

async function usuarioDelToken(token) {
  const carga = verificarAcceso(token)
  const usuario = await buscarActivoPorId(Number(carga.sub))
  if (!usuario) {
    throw new ErrorNoAutenticado('Tu cuenta ya no está activa', 'CUENTA_INACTIVA')
  }
  return usuario
}

/** Exige sesion. Deja la cuenta en `req.usuario`. */
export async function autenticar(req, _res, next) {
  try {
    const token = tokenDeCabecera(req)
    if (!token) throw new ErrorNoAutenticado()
    req.usuario = await usuarioDelToken(token)
    next()
  } catch (error) {
    next(error)
  }
}

/**
 * Autenticacion opcional: si viene token valido identifica al usuario, y si no
 * viene sigue como visitante anonimo. La usan las rutas publicas que muestran
 * un poco mas cuando quien mira es del panel (por ejemplo, una previsualizacion).
 */
export async function autenticarOpcional(req, _res, next) {
  const token = tokenDeCabecera(req)
  if (!token) return next()
  try {
    req.usuario = await usuarioDelToken(token)
  } catch {
    /// Un token malo en ruta publica no es un error: simplemente no hay sesion.
    req.usuario = null
  }
  next()
}
