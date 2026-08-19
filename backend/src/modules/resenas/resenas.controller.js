/** Controladores de resenas. Cuelgan de la ficha de un sitio. */

import * as servicio from './resenas.service.js'

export async function listar(req, res) {
  res.json(await servicio.listarDeSitio(req.params.slug, req.validado.consulta))
}

export async function crear(req, res) {
  res.status(201).json(await servicio.crear(req.params.slug, req.validado.cuerpo))
}
