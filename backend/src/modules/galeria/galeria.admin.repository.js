/** Acceso a datos de la bandeja de aportes fotográficos. */

import prisma from '../../shared/lib/prisma.js'

const SELECCION = {
  id: true,
  nombreAutor: true,
  correoAutor: true,
  mensaje: true,
  estado: true,
  aceptaTratamientoDatos: true,
  fechaTratamientoDatos: true,
  fechaCreacion: true,
  archivos: {
    select: {
      media: {
        select: {
          id: true,
          url: true,
          urlMiniatura: true,
          nombreArchivo: true,
          ancho: true,
          alto: true,
          tamanoBytes: true,
          textoAlternativo: true,
          categoriaGaleria: true,
          credito: true,
        },
      },
    },
  },
}

export async function listar(filtros, { salto, limite }) {
  const donde = {}
  if (filtros.estado) donde.estado = filtros.estado
  if (filtros.texto) {
    donde.OR = [
      { nombreAutor: { contains: filtros.texto } },
      { correoAutor: { contains: filtros.texto } },
      { mensaje: { contains: filtros.texto } },
    ]
  }

  const [filas, total] = await prisma.$transaction([
    prisma.aporteFotografico.findMany({
      where: donde,
      select: SELECCION,
      orderBy: [{ estado: 'asc' }, { fechaCreacion: 'asc' }],
      skip: salto,
      take: limite,
    }),
    prisma.aporteFotografico.count({ where: donde }),
  ])

  return { filas, total }
}

export const porId = (id) =>
  prisma.aporteFotografico.findUnique({ where: { id }, select: SELECCION })

export const contarPorEstado = () =>
  prisma.aporteFotografico.groupBy({
    by: ['estado'],
    _count: { estado: true },
    orderBy: { estado: 'asc' },
  })

export const pendientes = () => prisma.aporteFotografico.count({ where: { estado: 'PENDIENTE' } })

/**
 * Aprueba el aporte y publica sus fotografias en la galeria.
 *
 * Publicar es asignarles categoria: la galeria publica solo muestra lo que
 * tiene `categoriaGaleria`. Va en transaccion porque un aporte aprobado cuyas
 * fotos no llegaron a la galeria es peor que uno sin aprobar.
 */
export function aprobar(id, { mediaIds, categoriaGaleria, credito, coleccionId, anio }) {
  return prisma.$transaction(async (tx) => {
    await tx.media.updateMany({
      where: { id: { in: mediaIds } },
      data: {
        categoriaGaleria,
        credito,
        ...(coleccionId ? { coleccionId } : {}),
        ...(anio ? { anio } : {}),
      },
    })

    await tx.aporteFotografico.update({ where: { id }, data: { estado: 'APROBADO' } })
    return tx.aporteFotografico.findUnique({ where: { id }, select: SELECCION })
  })
}

/** Rechaza el aporte y retira sus fotos de la galería si estaban dentro. */
export function rechazar(id, mediaIds) {
  return prisma.$transaction(async (tx) => {
    await tx.media.updateMany({
      where: { id: { in: mediaIds } },
      data: { categoriaGaleria: null },
    })
    await tx.aporteFotografico.update({ where: { id }, data: { estado: 'RECHAZADO' } })
    return tx.aporteFotografico.findUnique({ where: { id }, select: SELECCION })
  })
}

export { SELECCION }
