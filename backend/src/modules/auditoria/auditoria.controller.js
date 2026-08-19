/** Controlador de la consulta de auditoría. */

import * as servicio from './auditoria.service.js'

export async function listar(req, res) {
  res.json(await servicio.listar(req.usuario, req.validado.consulta))
}
