/** Controladores de la moderación de reseñas. */

import * as servicio from './resenas.admin.service.js'

export async function listar(req, res) {
  res.json(await servicio.listar(req.usuario, req.validado.consulta))
}

export async function detalle(req, res) {
  res.json(await servicio.detalle(req.usuario, req.validado.params.id))
}

export async function moderar(req, res) {
  res.locals.auditado = true
  res.json(await servicio.moderar(req.usuario, req.validado.params.id, req.validado.cuerpo, req))
}

export async function moderarLote(req, res) {
  res.locals.auditado = true
  res.json(await servicio.moderarLote(req.usuario, req.validado.cuerpo, req))
}

export async function eliminar(req, res) {
  res.locals.auditado = true
  res.json(await servicio.eliminar(req.usuario, req.validado.params.id, req))
}
