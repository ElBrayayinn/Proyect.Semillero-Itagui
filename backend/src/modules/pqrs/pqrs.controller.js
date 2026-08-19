/** Controladores de PQRS. */

import * as servicio from './pqrs.service.js'

// --- Publico --------------------------------------------------------------

export async function radicar(req, res) {
  res.status(201).json(await servicio.radicar(req.validado.cuerpo, req.files ?? []))
}

export async function estadoPublico(req, res) {
  const { radicado, correo } = req.validado.cuerpo
  res.json(await servicio.estadoPublico(radicado, correo))
}

// --- Panel ----------------------------------------------------------------

export async function listar(req, res) {
  res.json(await servicio.listar(req.usuario, req.validado.consulta))
}

export async function detalle(req, res) {
  res.json(await servicio.detalle(req.usuario, req.validado.params.id))
}

export async function asignar(req, res) {
  res.locals.auditado = true
  res.json(
    await servicio.asignar(req.usuario, req.validado.params.id, req.validado.cuerpo.usuarioId, req),
  )
}

export async function responder(req, res) {
  res.locals.auditado = true
  res.json(await servicio.responder(req.usuario, req.validado.params.id, req.validado.cuerpo, req))
}

export async function trasladar(req, res) {
  res.locals.auditado = true
  res.json(await servicio.trasladar(req.usuario, req.validado.params.id, req.validado.cuerpo, req))
}

export async function plantillas(req, res) {
  res.json(await servicio.plantillas(req.usuario, req.validado.consulta.tipo))
}

export async function informeMensual(req, res) {
  res.json(await servicio.informeMensual(req.usuario, req.validado.consulta))
}
