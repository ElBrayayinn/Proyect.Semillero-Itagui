/** Controlador de la portada. */

import * as servicio from './portada.service.js'

export async function portada(_req, res) {
  res.json(await servicio.portada())
}
