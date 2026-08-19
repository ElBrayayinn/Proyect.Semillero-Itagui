/** Acceso a datos de resenas. */

import prisma from '../../shared/lib/prisma.js'

const APROBADA = { estado: 'APROBADA' }

/** Resenas visibles de un sitio, de la mas reciente a la mas antigua. */
export async function aprobadasDeSitio(sitioId, { salto, limite }) {
  const donde = { sitioId, ...APROBADA }

  const [filas, total] = await prisma.$transaction([
    prisma.resena.findMany({
      where: donde,
      select: {
        id: true,
        calificacion: true,
        comentario: true,
        nombreVisitante: true,
        fechaCreacion: true,
      },
      orderBy: { fechaCreacion: 'desc' },
      skip: salto,
      take: limite,
    }),
    prisma.resena.count({ where: donde }),
  ])

  return { filas, total }
}

/** Cuantas resenas hay de cada calificacion: el histograma de estrellas. */
export const distribucionDeSitio = (sitioId) =>
  prisma.resena.groupBy({
    by: ['calificacion'],
    where: { sitioId, ...APROBADA },
    _count: { _all: true },
    orderBy: { calificacion: 'desc' },
  })

export const crear = (datos) => prisma.resena.create({ data: datos })

/**
 * Recalcula el promedio y el total del sitio a partir de las resenas
 * aprobadas. Se llama al moderar, nunca al recibir: una resena pendiente no
 * mueve la calificacion.
 */
export async function recalcularCalificacion(sitioId) {
  const resumen = await prisma.resena.aggregate({
    where: { sitioId, ...APROBADA },
    _avg: { calificacion: true },
    _count: { _all: true },
  })

  const promedio = resumen._avg.calificacion ?? 0
  await prisma.sitio.update({
    where: { id: sitioId },
    data: {
      calificacionPromedio: Number(promedio.toFixed(2)),
      totalResenas: resumen._count._all,
    },
  })

  return { promedio: Number(promedio.toFixed(2)), total: resumen._count._all }
}
