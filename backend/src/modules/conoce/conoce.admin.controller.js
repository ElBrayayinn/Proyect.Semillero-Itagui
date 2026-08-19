/** Controladores del editor de contenido editorial. */

import * as servicio from './conoce.admin.service.js'

export async function bloques(req, res) {
  const { pagina } = req.validado.params
  const { idioma } = req.validado.consulta
  res.json(await servicio.bloques(pagina, idioma))
}

export async function guardar(req, res) {
  const { pagina, bloque } = req.validado.params
  const { idioma } = req.validado.consulta
  const { datos, orden } = req.validado.cuerpo
  res.json(await servicio.guardar(req, { pagina, bloque, idioma, datos, orden }))
}

export async function eliminar(req, res) {
  const { pagina, bloque } = req.validado.params
  const { idioma } = req.validado.consulta
  res.json(await servicio.eliminar(req, { pagina, bloque, idioma }))
}

export async function reordenar(req, res) {
  const { pagina } = req.validado.params
  const { idioma } = req.validado.consulta
  res.json(await servicio.reordenar(req, { pagina, idioma, bloques: req.validado.cuerpo.bloques }))
}
