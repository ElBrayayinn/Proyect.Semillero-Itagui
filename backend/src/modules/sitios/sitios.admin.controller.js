/** Controladores del editor de sitios. */

import * as servicio from './sitios.admin.service.js'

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

export async function versiones(req, res) {
  res.json(await servicio.versiones(req.usuario, req.validado.params.id))
}

export async function restaurar(req, res) {
  res.locals.auditado = true
  const { id, version } = req.validado.params
  res.json(await servicio.restaurar(req.usuario, id, version, req))
}

export async function calidad(req, res) {
  res.json(await servicio.calidad(req.usuario, req.validado.params.id))
}

export async function traducir(req, res) {
  res.locals.auditado = true
  res.json(
    await servicio.guardarTraduccion(req.usuario, req.validado.params.id, req.validado.cuerpo, req),
  )
}

export async function eliminar(req, res) {
  res.locals.auditado = true
  res.json(await servicio.eliminar(req.usuario, req.validado.params.id, req))
}
