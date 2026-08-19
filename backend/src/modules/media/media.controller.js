/** Controladores del banco de imagenes y documentos. */

import * as servicio from './media.service.js'

export async function listar(req, res) {
  res.json(await servicio.listar(req.usuario, req.validado.consulta))
}

export async function detalle(req, res) {
  res.json(await servicio.detalle(req.usuario, req.validado.params.id))
}

export async function almacenamiento(req, res) {
  res.json(await servicio.almacenamientoUsado(req.usuario))
}

export async function subir(req, res) {
  res.locals.auditado = true
  res.status(201).json(await servicio.subir(req.usuario, req.files, req.validado.cuerpo, req))
}

export async function actualizar(req, res) {
  res.locals.auditado = true
  res.json(await servicio.actualizar(req.usuario, req.validado.params.id, req.validado.cuerpo, req))
}

export async function usos(req, res) {
  res.json(await servicio.usos(req.usuario, req.validado.params.id))
}

export async function eliminar(req, res) {
  res.locals.auditado = true
  res.json(await servicio.eliminar(req.usuario, req.validado.params.id, req))
}

// --- Colecciones ----------------------------------------------------------

export async function colecciones(req, res) {
  res.json(await servicio.colecciones(req.usuario))
}

export async function crearColeccion(req, res) {
  res.locals.auditado = true
  res.status(201).json(await servicio.crearColeccion(req.usuario, req.validado.cuerpo, req))
}

export async function actualizarColeccion(req, res) {
  res.locals.auditado = true
  res.json(
    await servicio.actualizarColeccion(req.usuario, req.validado.params.id, req.validado.cuerpo, req),
  )
}

export async function eliminarColeccion(req, res) {
  res.locals.auditado = true
  res.json(await servicio.eliminarColeccion(req.usuario, req.validado.params.id, req))
}
