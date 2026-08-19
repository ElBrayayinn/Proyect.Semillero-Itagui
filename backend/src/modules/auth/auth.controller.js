/**
 * Controladores de autenticacion.
 *
 * Solo traducen entre HTTP y el service: leen lo validado, ponen o quitan la
 * cookie de refresco y responden. Ninguna regla vive aqui.
 */

import { COOKIE_REFRESCO, opcionesCookie } from '../../shared/lib/jwt.js'
import { ipDe } from '../../shared/lib/auditoria.js'
import * as servicio from './auth.service.js'

/** El refresco nunca viaja en el cuerpo: solo en la cookie httpOnly. */
function ponerCookie(res, refresco) {
  res.cookie(COOKIE_REFRESCO, refresco, opcionesCookie())
}

function quitarCookie(res) {
  res.clearCookie(COOKIE_REFRESCO, { ...opcionesCookie(), maxAge: undefined })
}

export async function login(req, res) {
  const { correo, contrasena } = req.validado.cuerpo
  const { usuario, acceso, refresco } = await servicio.iniciarSesion({
    correo,
    contrasena,
    ip: ipDe(req),
  })

  ponerCookie(res, refresco)
  res.json({ usuario, acceso })
}

export async function refrescar(req, res) {
  const { usuario, acceso, refresco } = await servicio.refrescar(req.cookies?.[COOKIE_REFRESCO])
  ponerCookie(res, refresco)
  res.json({ usuario, acceso })
}

export async function logout(req, res) {
  await servicio.cerrarSesion(req.cookies?.[COOKIE_REFRESCO], req.usuario?.id ?? null, ipDe(req))
  quitarCookie(res)
  res.json({ mensaje: 'Sesión cerrada' })
}

export async function recuperar(req, res) {
  res.json(await servicio.solicitarRecuperacion(req.validado.cuerpo.correo))
}

export async function restablecer(req, res) {
  res.json(await servicio.restablecer(req.validado.cuerpo))
}

export async function aceptarInvitacion(req, res) {
  const { usuario, acceso, refresco } = await servicio.aceptarInvitacion(req.validado.cuerpo)
  ponerCookie(res, refresco)
  res.status(201).json({ usuario, acceso })
}

export async function cambiarContrasena(req, res) {
  res.json(await servicio.cambiarContrasena(req.usuario, req.validado.cuerpo))
}

export function yo(req, res) {
  res.json(servicio.yo(req.usuario))
}
