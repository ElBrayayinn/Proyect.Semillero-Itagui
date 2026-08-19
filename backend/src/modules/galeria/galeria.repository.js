/** Acceso a datos de la galeria publica y de los aportes ciudadanos. */

import prisma from '../../shared/lib/prisma.js'

/** Solo sale a la galeria lo que tiene categoria asignada desde el panel. */
const EN_GALERIA = { categoriaGaleria: { not: null } }

const SELECCION = {
  id: true,
  url: true,
  urlMiniatura: true,
  textoAlternativo: true,
  categoriaGaleria: true,
  credito: true,
  anio: true,
  ancho: true,
  alto: true,
  tipo: true,
  esKitPrensa: true,
  coleccion: { select: { id: true, nombre: true } },
}

export async function listar(filtros, { salto, limite }) {
  const donde = { ...EN_GALERIA }
  if (filtros.categoria) donde.categoriaGaleria = filtros.categoria
  if (filtros.tipo) donde.tipo = filtros.tipo
  if (filtros.coleccionId) donde.coleccionId = filtros.coleccionId
  if (filtros.kitPrensa !== undefined) donde.esKitPrensa = filtros.kitPrensa

  const [filas, total] = await prisma.$transaction([
    prisma.media.findMany({
      where: donde,
      select: SELECCION,
      orderBy: [{ fechaCreacion: 'desc' }, { id: 'desc' }],
      skip: salto,
      take: limite,
    }),
    prisma.media.count({ where: donde }),
  ])

  return { filas, total }
}

/** Categorias con material, para armar el filtro de la galeria. */
export const categoriasConMaterial = () =>
  prisma.media.groupBy({
    by: ['categoriaGaleria'],
    where: EN_GALERIA,
    _count: { _all: true },
    orderBy: { categoriaGaleria: 'asc' },
  })

export const colecciones = () =>
  prisma.coleccion.findMany({
    select: {
      id: true,
      nombre: true,
      descripcion: true,
      portadaMedia: { select: { url: true, urlMiniatura: true, textoAlternativo: true } },
      _count: { select: { archivos: true } },
    },
    orderBy: { nombre: 'asc' },
  })

/** Crea el aporte y sus archivos en una sola transaccion. */
export const crearAporte = (datos, archivos) =>
  prisma.aporteFotografico.create({
    data: {
      ...datos,
      archivos: {
        create: archivos.map((media) => ({ media: { create: media } })),
      },
    },
    include: { archivos: true },
  })
