/** Controladores de la agenda. */

import { registrarDesde } from '../analitica/analitica.service.js'
import * as servicio from './eventos.service.js'

export async function listar(req, res) {
  res.json(await servicio.listar(req.validado.consulta))
}

export async function ficha(req, res) {
  const evento = await servicio.ficha(req.validado.params.slug)
  registrarDesde(req, { tipo: 'VISTA_EVENTO', entidadId: evento.id })
  res.json(evento)
}

export async function calendario(req, res) {
  const { contenido, nombreArchivo } = await servicio.calendario(req.validado.params.slug)

  res.setHeader('Content-Type', 'text/calendar; charset=utf-8')
  res.setHeader('Content-Disposition', `attachment; filename="${nombreArchivo}"`)
  res.send(contenido)
}
