/** Controladores de configuracion. Solo delegan. */

import * as servicio from './configuracion.service.js'

export async function publica(_req, res) {
  res.json(await servicio.configuracionPublica())
}
