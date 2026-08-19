/** Controladores del contenido editorial. */

import * as servicio from './conoce.service.js'

export async function conoce(_req, res) {
  res.json(await servicio.conoce())
}

export async function pieDePagina(_req, res) {
  res.json(await servicio.pieDePagina())
}
