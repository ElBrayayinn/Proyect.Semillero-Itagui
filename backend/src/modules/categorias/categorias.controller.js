/** Controladores de categorias. */

import * as servicio from './categorias.service.js'

export async function listar(_req, res) {
  res.json({ datos: await servicio.listar() })
}
