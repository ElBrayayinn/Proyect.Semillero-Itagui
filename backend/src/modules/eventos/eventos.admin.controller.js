/** Controladores del editor de la agenda. */

import * as servicio from './eventos.admin.service.js'

export async function listar(req, res) {
  res.json(await servicio.listar(req.usuario, req.validado.consulta))
}

export async function detalle(req, res) {
  res.json(await servicio.detalle(req.usuario, req.validado.params.id))
}

export async function crear(req, res) {
  res.locals.auditado = true
  res.status(201).json(await servicio.crear(req.usuario, req.validado.cuerpo, req))
}

export async function actualizar(req, res) {
  res.locals.auditado = true
  res.json(await servicio.actualizar(req.usuario, req.validado.params.id, req.validado.cuerpo, req))
}

export async function cambiarEstado(req, res) {
  res.locals.auditado = true
  res.json(
    await servicio.cambiarEstado(req.usuario, req.validado.params.id, req.validado.cuerpo, req),
  )
}

export async function programar(req, res) {
  res.locals.auditado = true
  res.json(await servicio.programar(req.usuario, req.validado.params.id, req.validado.cuerpo, req))
}

export async function prepublicacion(req, res) {
  res.json(await servicio.prepublicacion(req.usuario, req.validado.params.id))
}

export async function eliminar(req, res) {
  res.locals.auditado = true
  res.json(await servicio.eliminar(req.usuario, req.validado.params.id, req))
}
