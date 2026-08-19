/** Controladores de la moderación de aportes fotográficos. */

import * as servicio from './galeria.admin.service.js'

export async function listar(req, res) {
  res.json(await servicio.listar(req.usuario, req.validado.consulta))
}

export async function detalle(req, res) {
  res.json(await servicio.detalle(req.usuario, req.validado.params.id))
}

export async function aprobar(req, res) {
  res.locals.auditado = true
  res.json(await servicio.aprobar(req.usuario, req.validado.params.id, req.validado.cuerpo, req))
}

export async function rechazar(req, res) {
  res.locals.auditado = true
  res.json(await servicio.rechazar(req.usuario, req.validado.params.id, req.validado.cuerpo, req))
}
