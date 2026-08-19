/** Controladores de las cuentas del panel. */

import * as servicio from './usuarios.service.js'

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

export async function cambiarActivo(req, res) {
  res.locals.auditado = true
  res.json(
    await servicio.cambiarActivo(req.usuario, req.validado.params.id, req.validado.cuerpo, req),
  )
}

export async function reinvitar(req, res) {
  res.locals.auditado = true
  res.json(await servicio.reinvitar(req.usuario, req.validado.params.id, req))
}
