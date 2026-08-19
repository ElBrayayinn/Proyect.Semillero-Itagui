/** Controladores del planificador de visita. */

import { documentoDelPlan } from './planificador.pdf.js'
import * as servicio from './planificador.service.js'

export async function generar(req, res) {
  res.status(201).json(await servicio.generar(req.validado.cuerpo, req))
}

export async function obtener(req, res) {
  res.json(await servicio.obtener(req.validado.params.codigo, req))
}

export async function actualizar(req, res) {
  res.json(await servicio.actualizar(req.validado.params.codigo, req.validado.cuerpo, req))
}

/**
 * El plan en PDF.
 *
 * `inline` para que el navegador lo muestre en vez de descargarlo a ciegas;
 * quien quiera guardarlo ya tiene el botón de su visor.
 */
export async function pdf(req, res) {
  const plan = await servicio.obtener(req.validado.params.codigo)

  res.setHeader('Content-Type', 'application/pdf')
  res.setHeader('Content-Disposition', `inline; filename="mi-recorrido-${plan.codigo}.pdf"`)

  documentoDelPlan(plan).pipe(res)
}
