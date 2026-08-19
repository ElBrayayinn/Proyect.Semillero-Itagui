/** Controladores de los informes y las exportaciones. */

import * as servicio from './informes.service.js'

export async function disponibles(req, res) {
  res.json(servicio.disponibles(req.usuario))
}

/**
 * Responde el archivo.
 *
 * `attachment` porque un informe se descarga y se archiva: nadie quiere que
 * una hoja de cálculo de 800 filas se abra dentro de una pestaña.
 */
function responder(res, { nombre, mime, contenido, flujo }) {
  res.setHeader('Content-Type', mime)
  res.setHeader('Content-Disposition', `attachment; filename="${nombre}"`)

  if (flujo) return flujo.pipe(res)
  res.setHeader('Content-Length', contenido.length)
  return res.end(contenido)
}

export async function generar(req, res) {
  res.locals.auditado = true
  responder(res, await servicio.generar(req.usuario, req.validado.cuerpo, req))
}

export async function exportarSitios(req, res) {
  res.locals.auditado = true
  responder(res, await servicio.exportarSitios(req.usuario, req))
}
