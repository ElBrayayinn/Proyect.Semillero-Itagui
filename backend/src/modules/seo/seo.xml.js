/**
 * Serializacion del sitemap.
 *
 * XML a mano y no una libreria: el formato son cuatro etiquetas y el escapado
 * de cinco caracteres, y una dependencia mas por eso no se justifica. Lo que si
 * hay que respetar al pie de la letra es el protocolo de sitemaps.org, porque
 * un XML invalido no se corrige solo: Google deja de leer el archivo entero.
 */

const ESPACIO = 'http://www.sitemaps.org/schemas/sitemap/0.9'
const ESPACIO_XHTML = 'http://www.w3.org/1999/xhtml'

/** Tope del protocolo: 50.000 URL o 50 MB por archivo. */
export const MAXIMO_URLS = 50_000

/**
 * Escapa los cinco caracteres que el XML reserva.
 *
 * Las URL del portal llevan slugs sin tildes ni ampersands, pero el escapado no
 * es opcional: basta un `&` en un parametro para romper el archivo completo.
 */
export const escapar = (texto) =>
  String(texto ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')

/** `lastmod` en formato W3C. La fecha completa con hora es valida y mas precisa. */
export const marcaDeTiempo = (fecha) =>
  fecha instanceof Date && !Number.isNaN(fecha.getTime()) ? fecha.toISOString() : null

function etiquetasAlternativas(alternativas = []) {
  return alternativas
    .map(
      (a) =>
        `    <xhtml:link rel="alternate" hreflang="${escapar(a.idioma)}" href="${escapar(a.url)}"/>`,
    )
    .join('\n')
}

/**
 * Un `<urlset>` con las entradas dadas.
 * @param {Array<{url:string, lastmod?:Date|null, cambia?:string, prioridad?:number,
 *                alternativas?:Array<{idioma:string,url:string}>}>} entradas
 */
export function urlset(entradas) {
  const cuerpo = entradas
    .slice(0, MAXIMO_URLS)
    .map((entrada) => {
      const lineas = [`    <loc>${escapar(entrada.url)}</loc>`]

      const lastmod = marcaDeTiempo(entrada.lastmod)
      if (lastmod) lineas.push(`    <lastmod>${lastmod}</lastmod>`)
      if (entrada.cambia) lineas.push(`    <changefreq>${entrada.cambia}</changefreq>`)
      if (entrada.prioridad != null) {
        lineas.push(`    <priority>${entrada.prioridad.toFixed(1)}</priority>`)
      }

      const alternativas = etiquetasAlternativas(entrada.alternativas)
      if (alternativas) lineas.push(alternativas)

      return `  <url>\n${lineas.join('\n')}\n  </url>`
    })
    .join('\n')

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    `<urlset xmlns="${ESPACIO}" xmlns:xhtml="${ESPACIO_XHTML}">`,
    cuerpo,
    '</urlset>',
    '',
  ]
    .filter((parte) => parte !== '')
    .join('\n')
}

/** Indice que apunta a los sitemaps por seccion. */
export function indice(mapas) {
  const cuerpo = mapas
    .map((mapa) => {
      const lastmod = marcaDeTiempo(mapa.lastmod)
      return [
        '  <sitemap>',
        `    <loc>${escapar(mapa.url)}</loc>`,
        ...(lastmod ? [`    <lastmod>${lastmod}</lastmod>`] : []),
        '  </sitemap>',
      ].join('\n')
    })
    .join('\n')

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    `<sitemapindex xmlns="${ESPACIO}">`,
    cuerpo,
    '</sitemapindex>',
    '',
  ].join('\n')
}
