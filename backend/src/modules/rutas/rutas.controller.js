/** Controladores del proxy de rutas. */

import * as servicio from './rutas.service.js'

export async function calcular(req, res) {
  res.json(await servicio.calcular(req.validado.cuerpo, req))
}

export async function recalcular(req, res) {
  res.json(await servicio.recalcular(req.validado.cuerpo))
}

export async function deRecorrido(req, res) {
  res.json(await servicio.deRecorrido(req.validado.params.id, req.validado.cuerpo, req))
}

export async function optimizar(req, res) {
  res.json(await servicio.optimizar(req.validado.cuerpo, req))
}

export async function matriz(req, res) {
  res.json(await servicio.matriz(req.validado.consulta))
}

export async function llegada(req, res) {
  res.json(await servicio.confirmarLlegada(req.validado.cuerpo, req))
}
