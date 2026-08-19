/** Entrega de sitemap.xml y robots.txt. */

import { ErrorNoEncontrado } from '../../shared/errors/index.js'
import * as servicio from './seo.service.js'

/// Media hora en el navegador del robot: el contenido cambia poco y el archivo
/// se regenera solo cuando la cache del service vence.
const CACHE_HTTP = 'public, max-age=1800'

export async function indice(_req, res) {
  res.type('application/xml').set('Cache-Control', CACHE_HTTP).send(await servicio.indiceDeSitemaps())
}

export async function seccion(req, res) {
  const xml = await servicio.seccion(req.params.seccion)
  if (!xml) throw new ErrorNoEncontrado('Ese mapa del sitio no existe')

  res.type('application/xml').set('Cache-Control', CACHE_HTTP).send(xml)
}

export async function robots(_req, res) {
  res.type('text/plain').set('Cache-Control', CACHE_HTTP).send(await servicio.robots())
}
