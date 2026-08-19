/** Controladores de la galeria. */

import * as servicio from './galeria.service.js'

export async function listar(req, res) {
  res.json(await servicio.listar(req.validado.consulta))
}

export async function kitPrensa(req, res) {
  res.json(await servicio.kitPrensa(req.validado.consulta))
}

export async function colecciones(_req, res) {
  res.json(await servicio.colecciones())
}

export async function crearAporte(req, res) {
  res.status(201).json(await servicio.crearAporte(req.validado.cuerpo, req.files ?? []))
}
