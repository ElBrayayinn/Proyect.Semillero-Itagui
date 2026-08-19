/** Controladores del boletin. */

import config from '../../config/index.js'
import * as servicio from './boletin.service.js'

export async function suscribir(req, res) {
  res.status(201).json(await servicio.suscribir(req.validado.cuerpo))
}

/**
 * Baja desde el enlace del correo.
 *
 * Devuelve una redirección, no JSON: quien llega aquí lo hace desde el cliente
 * de correo, con el navegador y sin JavaScript de por medio. La confirmación la
 * muestra el portal, que es donde vive la identidad visual.
 */
export async function baja(req, res) {
  const { correo } = await servicio.darDeBaja(req.validado.params.token)
  const destino = new URL('/boletin/baja', config.urlPortal)
  destino.searchParams.set('correo', correo)
  res.redirect(302, destino.toString())
}
