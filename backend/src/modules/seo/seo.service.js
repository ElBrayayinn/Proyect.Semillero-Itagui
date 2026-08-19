/**
 * Mapa del sitio y reglas de rastreo.
 *
 * El portal es una SPA: el HTML que llega al robot no trae ni una ficha. El
 * sitemap es, entonces, la unica forma de que Google sepa que existen veinte
 * sitios, doce recorridos y veintiocho eventos. Por eso lo sirve el backend, que
 * es quien conoce que esta publicado y cuando cambio por ultima vez, y no un
 * archivo estatico que alguien tendria que acordarse de regenerar.
 *
 * Se cachea en memoria cinco minutos. Un robot pide el archivo cada varias
 * horas, pero un rastreador mal configurado puede pedirlo cada segundo, y
 * recorrer el inventario completo en cada peticion no es aceptable.
 */

import config from '../../config/index.js'
import { canonica } from '../../shared/lib/seo.js'
import { bandera } from '../configuracion/configuracion.service.js'
import * as repositorio from './seo.repository.js'
import { urlset, indice } from './seo.xml.js'

const VIDA_CACHE_MS = 5 * 60 * 1000

/**
 * Paginas fijas del portal con su peso relativo.
 *
 * La prioridad es una senal comparativa dentro del propio sitio, no una nota:
 * decir que todo vale 1.0 equivale a no decir nada. La portada manda, las vistas
 * de inventario van detras y los tramites cierran.
 *
 * Quedan fuera a proposito las paginas sin contenido indexable: `/mi-recorrido`
 * (privada, por codigo), `/buscar` (resultados, contenido duplicado),
 * `/confirmacion` (pantalla de paso) y todo el catalogo de componentes.
 */
const PAGINAS = [
  { ruta: '/', prioridad: 1.0, cambia: 'daily' },
  { ruta: '/sitios', prioridad: 0.9, cambia: 'daily' },
  { ruta: '/agenda', prioridad: 0.9, cambia: 'daily' },
  { ruta: '/recorridos', prioridad: 0.8, cambia: 'weekly' },
  { ruta: '/dormir-y-comer', prioridad: 0.8, cambia: 'weekly' },
  { ruta: '/mapa', prioridad: 0.7, cambia: 'weekly' },
  { ruta: '/conoce', prioridad: 0.7, cambia: 'monthly' },
  { ruta: '/galeria', prioridad: 0.6, cambia: 'weekly' },
  { ruta: '/planea', prioridad: 0.6, cambia: 'monthly' },
  { ruta: '/registrar', prioridad: 0.5, cambia: 'monthly' },
  { ruta: '/contacto', prioridad: 0.5, cambia: 'monthly' },
  { ruta: '/mapa-del-sitio', prioridad: 0.3, cambia: 'monthly' },
]

/** Rutas que ningun buscador debe recorrer, se lo pidan o no. */
const VEDADAS = [
  '/admin',
  '/api/admin',
  '/mi-recorrido',
  '/confirmacion',
  /// Confirmación de baja del boletín: lleva el correo en la URL.
  '/boletin',
  '/componentes',
  '/pantallas',
  '/carga',
]

/** Secciones del indice. Cada una es un `urlset` independiente. */
export const SECCIONES = ['paginas', 'sitios', 'eventos', 'recorridos', 'categorias']

const cache = new Map()

/** Borra la cache del sitemap. La llaman las escrituras del panel. */
export function invalidar() {
  cache.clear()
}

async function cacheado(clave, producir) {
  const guardado = cache.get(clave)
  if (guardado && Date.now() < guardado.vence) return guardado.valor

  const valor = await producir()
  cache.set(clave, { valor, vence: Date.now() + VIDA_CACHE_MS })
  return valor
}

/** Enlaces alternativos solo cuando la traduccion existe de verdad. */
const alternativasDe = (ruta, traducida) =>
  traducida
    ? [
        { idioma: 'es-CO', url: canonica(ruta) },
        { idioma: 'en', url: canonica(`/en${ruta}`) },
        { idioma: 'x-default', url: canonica(ruta) },
      ]
    : undefined

/**
 * Entradas de una seccion.
 * @param {string} seccion
 * @returns {Promise<Array<object>>}
 */
async function entradas(seccion) {
  const ahora = new Date()

  if (seccion === 'paginas') {
    const lastmod = await repositorio.ultimoCambio()
    return PAGINAS.map((pagina) => ({
      url: canonica(pagina.ruta),
      lastmod,
      cambia: pagina.cambia,
      prioridad: pagina.prioridad,
    }))
  }

  if (seccion === 'sitios') {
    const [fichas, traducidos] = await Promise.all([
      repositorio.sitios(ahora),
      repositorio.slugsTraducidos(),
    ])
    return fichas.map((ficha) => ({
      url: canonica(`/sitios/${ficha.slug}`),
      lastmod: ficha.fechaActualizacion,
      cambia: 'weekly',
      /// Un destacado es lo que la Secretaria quiere que se encuentre primero.
      prioridad: ficha.destacado ? 0.9 : 0.7,
      alternativas: alternativasDe(`/sitios/${ficha.slug}`, traducidos.has(ficha.slug)),
    }))
  }

  if (seccion === 'eventos') {
    const agenda = await repositorio.eventos(ahora)
    return agenda.map((evento) => ({
      url: canonica(`/agenda/${evento.slug}`),
      lastmod: evento.fechaActualizacion,
      // Un evento que ya pasó no vuelve a cambiar; uno por venir puede moverse
      // de hora o cancelarse cualquier día.
      cambia: evento.fecha < ahora ? 'yearly' : 'daily',
      prioridad: evento.fecha < ahora ? 0.3 : 0.8,
    }))
  }

  if (seccion === 'recorridos') {
    const lista = await repositorio.recorridos()
    return lista.map((recorrido) => ({
      url: canonica(`/recorridos/${recorrido.slug}`),
      lastmod: recorrido.fechaActualizacion,
      cambia: 'monthly',
      prioridad: 0.7,
    }))
  }

  if (seccion === 'categorias') {
    const lista = await repositorio.categorias()
    return lista.map((categoria) => ({
      /// La vista de sitios refleja sus filtros en la URL: son paginas reales.
      url: canonica(`/sitios?categoria=${categoria.slug}`),
      lastmod: categoria.fechaActualizacion,
      cambia: 'weekly',
      prioridad: 0.6,
    }))
  }

  return []
}

/** XML de una seccion. */
export async function seccion(nombre) {
  if (!SECCIONES.includes(nombre)) return null
  return cacheado(nombre, async () => urlset(await entradas(nombre)))
}

/** Indice que apunta a las cinco secciones. */
export async function indiceDeSitemaps() {
  return cacheado('indice', async () => {
    const lastmod = await repositorio.ultimoCambio()
    return indice(
      SECCIONES.map((nombre) => ({ url: `${config.urlApi}/sitemap-${nombre}.xml`, lastmod })),
    )
  })
}

/**
 * `robots.txt`.
 *
 * En mantenimiento se prohibe todo el portal: mientras la API responde 503, el
 * robot que pase indexaria la pagina de aviso como si fuera el contenido. Fuera
 * de produccion tambien, porque un entorno de pruebas indexado compite con el
 * portal de verdad en los resultados.
 */
export async function robots() {
  const enMantenimiento = await bandera('modoMantenimiento', false)
  const cerrado = enMantenimiento || !config.esProduccion

  const lineas = ['User-agent: *']

  if (cerrado) {
    lineas.push('Disallow: /')
    const motivo = enMantenimiento
      ? 'Portal en mantenimiento: no se indexa hasta que vuelva.'
      : `Entorno «${config.entorno}»: no es el portal público.`
    lineas.unshift(`# ${motivo}`, '')
    return `${lineas.join('\n')}\n`
  }

  lineas.push('Allow: /')
  for (const ruta of VEDADAS) lineas.push(`Disallow: ${ruta}`)
  lineas.push(
    '',
    /// Cortesía con el servidor de la Alcaldía, no con el buscador.
    'Crawl-delay: 1',
    '',
    `Sitemap: ${config.urlApi}/sitemap.xml`,
    '',
  )

  return lineas.join('\n')
}

export { PAGINAS, VEDADAS }
