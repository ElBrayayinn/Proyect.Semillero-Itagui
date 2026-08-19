/**
 * Acceso a datos del sitemap.
 *
 * Solo se seleccionan `slug` y `fechaActualizacion`: el mapa del sitio es una
 * lista de direcciones, no un volcado del inventario. Con veinte sitios da
 * igual, con dos mil no.
 */

import prisma from '../../shared/lib/prisma.js'

const COLUMNAS = { slug: true, fechaActualizacion: true }

/** Fichas publicadas y ya visibles: una programada para mañana no se indexa hoy. */
export function sitios(ahora = new Date()) {
  return prisma.sitio.findMany({
    where: {
      estado: 'PUBLICADO',
      OR: [{ visibleDesde: null }, { visibleDesde: { lte: ahora } }],
    },
    select: { ...COLUMNAS, destacado: true },
    orderBy: { fechaActualizacion: 'desc' },
  })
}

/**
 * Eventos publicados. Los cancelados siguen en el mapa mientras no hayan
 * pasado: quien busca el evento merece encontrar la página que dice que se
 * canceló, en vez de un 404 sin explicación.
 */
export function eventos(ahora = new Date()) {
  return prisma.evento.findMany({
    where: {
      estado: { in: ['PUBLICADO', 'CANCELADO'] },
      OR: [{ publicarEl: null }, { publicarEl: { lte: ahora } }],
    },
    select: { ...COLUMNAS, fecha: true, estado: true },
    orderBy: { fecha: 'desc' },
  })
}

export function recorridos() {
  return prisma.recorrido.findMany({
    where: { estado: 'PUBLICADO' },
    select: COLUMNAS,
    orderBy: { fechaActualizacion: 'desc' },
  })
}

export function categorias() {
  return prisma.categoria.findMany({
    where: { activa: true, tipo: 'SITIO' },
    select: COLUMNAS,
    orderBy: { orden: 'asc' },
  })
}

/** Fichas con traducción al inglés publicada: son las únicas con `hreflang`. */
export async function slugsTraducidos() {
  const filas = await prisma.sitioTraduccion.findMany({
    where: { idioma: 'EN', estado: 'PUBLICADO' },
    select: { sitio: { select: { slug: true } } },
  })
  return new Set(filas.map((f) => f.sitio.slug))
}

/** Última escritura del portal, para el `lastmod` de las páginas fijas. */
export async function ultimoCambio() {
  const [sitio, evento, pagina] = await Promise.all([
    prisma.sitio.findFirst({ orderBy: { fechaActualizacion: 'desc' }, select: { fechaActualizacion: true } }),
    prisma.evento.findFirst({ orderBy: { fechaActualizacion: 'desc' }, select: { fechaActualizacion: true } }),
    prisma.contenidoPagina.findFirst({ orderBy: { fechaActualizacion: 'desc' }, select: { fechaActualizacion: true } }),
  ])

  const fechas = [sitio, evento, pagina].map((f) => f?.fechaActualizacion).filter(Boolean)
  return fechas.length ? new Date(Math.max(...fechas.map((f) => f.getTime()))) : new Date()
}
