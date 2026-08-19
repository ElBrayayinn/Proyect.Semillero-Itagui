/** Controladores de las estadísticas. */

import * as servicio from './estadisticas.service.js'

export async function panel(req, res) {
  res.json(await servicio.panel(req.usuario, req.validado.consulta))
}

export async function comparativo(req, res) {
  res.json(await servicio.comparativo(req.usuario))
}

export async function sinResultado(req, res) {
  res.json(await servicio.sinResultado(req.usuario, req.validado.consulta))
}
