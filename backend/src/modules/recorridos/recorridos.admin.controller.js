/** Controladores del editor de recorridos. */

import * as servicio from './recorridos.admin.service.js'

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

export async function guardarParadas(req, res) {
  res.locals.auditado = true
  res.json(
    await servicio.guardarParadas(
      req.usuario,
      req.validado.params.id,
      req.validado.cuerpo.paradas,
      req,
    ),
  )
}

export async function calculo(req, res) {
  res.json(await servicio.calculo(req.usuario, req.validado.params.id))
}

export async function cambiarEstado(req, res) {
  res.locals.auditado = true
  res.json(
    await servicio.cambiarEstado(req.usuario, req.validado.params.id, req.validado.cuerpo, req),
  )
}

export async function eliminar(req, res) {
  res.locals.auditado = true
  res.json(await servicio.eliminar(req.usuario, req.validado.params.id, req))
}
