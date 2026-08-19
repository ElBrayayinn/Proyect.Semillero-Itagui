/** Controladores de recorridos. */

import { registrarDesde } from '../analitica/analitica.service.js'
import * as servicio from './recorridos.service.js'

export async function listar(req, res) {
  res.json(await servicio.listar(req.validado.consulta))
}

export async function ficha(req, res) {
  const recorrido = await servicio.ficha(req.validado.params.slug)
  registrarDesde(req, { tipo: 'VISTA_RECORRIDO', entidadId: recorrido.id })
  res.json(recorrido)
}
