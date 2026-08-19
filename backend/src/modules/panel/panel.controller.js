/** Controladores del resumen del panel. */

import * as servicio from './panel.service.js'

export async function resumen(req, res) {
  res.json(await servicio.resumen(req.usuario))
}

export async function carga(req, res) {
  res.json(await servicio.carga(req.usuario))
}
