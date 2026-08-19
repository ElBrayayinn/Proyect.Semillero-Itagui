/** Controladores de la configuración del portal. */

import * as servicio from './configuracion.admin.service.js'

export async function listar(req, res) {
  res.json(await servicio.listar(req.usuario))
}

export async function guardar(req, res) {
  res.locals.auditado = true
  res.json(await servicio.guardar(req.usuario, req.validado.cuerpo, req))
}
