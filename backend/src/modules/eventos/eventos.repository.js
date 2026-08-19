/**
 * Acceso a datos de la agenda.
 *
 * Un evento sale al portal si esta PUBLICADO, si esta CANCELADO —quien ya
 * tenia el plan necesita enterarse de que se cayo— o si estaba PROGRAMADO y su
 * fecha de publicacion ya paso. Los borradores no salen nunca.
 */

import prisma from '../../shared/lib/prisma.js'

/** Condicion de visibilidad publica de un evento. */
export const visiblePublicamente = (ahora = new Date()) => ({
  OR: [
    { estado: 'PUBLICADO' },
    { estado: 'CANCELADO' },
    { estado: 'PROGRAMADO', publicarEl: { lte: ahora } },
  ],
})

/** Columnas de la tarjeta de la agenda. */
const SELECCION_TARJETA = {
  id: true,
  slug: true,
  titulo: true,
  fecha: true,
  horaInicio: true,
  duracionMinutos: true,
  todoElDia: true,
  categoriaEvento: true,
  entradaLibre: true,
  costo: true,
  estado: true,
  destacadoEnPortada: true,
  lugarTexto: true,
  requiereInscripcion: true,
  imagenPortada: { select: { url: true, urlMiniatura: true, textoAlternativo: true } },
  sitio: { select: { slug: true, nombre: true, comuna: true } },
}

function condiciones(filtros = {}) {
  const donde = { ...visiblePublicamente() }

  if (filtros.desde || filtros.hasta) {
    donde.fecha = {}
    if (filtros.desde) donde.fecha.gte = filtros.desde
    if (filtros.hasta) donde.fecha.lte = filtros.hasta
  }
  if (filtros.categoria) donde.categoriaEvento = filtros.categoria
  if (filtros.sitioId) donde.sitioId = filtros.sitioId
  if (filtros.destacado !== undefined) donde.destacadoEnPortada = filtros.destacado
  if (filtros.texto) donde.titulo = { contains: filtros.texto }

  return donde
}

/** Listado paginado, del evento mas proximo al mas lejano. */
export async function listar(filtros, { salto, limite }) {
  const donde = condiciones(filtros)

  const [filas, total] = await prisma.$transaction([
    prisma.evento.findMany({
      where: donde,
      select: SELECCION_TARJETA,
      orderBy: [{ fecha: 'asc' }, { horaInicio: 'asc' }],
      skip: salto,
      take: limite,
    }),
    prisma.evento.count({ where: donde }),
  ])

  return { filas, total }
}

/** Fechas con eventos en un rango: son las marcas del calendario del mes. */
export const fechasConEventos = (desde, hasta) =>
  prisma.evento.groupBy({
    by: ['fecha'],
    where: { ...visiblePublicamente(), fecha: { gte: desde, lte: hasta } },
    _count: { _all: true },
    orderBy: { fecha: 'asc' },
  })

/** Ficha completa del evento. */
export const porSlug = (slug) =>
  prisma.evento.findFirst({
    where: { slug, ...visiblePublicamente() },
    include: {
      imagenPortada: { select: { url: true, urlMiniatura: true, textoAlternativo: true } },
      sitio: {
        select: {
          slug: true,
          nombre: true,
          direccion: true,
          comuna: true,
          latitud: true,
          longitud: true,
        },
      },
    },
  })

/** Otros eventos de la misma categoría, para el pie de la ficha. */
export const relacionados = (evento, limite = 3) =>
  prisma.evento.findMany({
    where: {
      ...visiblePublicamente(),
      id: { not: evento.id },
      categoriaEvento: evento.categoriaEvento,
      fecha: { gte: new Date() },
    },
    select: SELECCION_TARJETA,
    orderBy: { fecha: 'asc' },
    take: limite,
  })

export { SELECCION_TARJETA }
