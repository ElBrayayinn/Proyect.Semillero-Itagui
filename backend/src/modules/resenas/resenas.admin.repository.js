/** Acceso a datos de la bandeja de moderación de reseñas. */

import prisma from '../../shared/lib/prisma.js'

const SELECCION = {
  id: true,
  calificacion: true,
  comentario: true,
  nombreVisitante: true,
  correoVisitante: true,
  estado: true,
  fechaCreacion: true,
  sitio: { select: { id: true, slug: true, nombre: true } },
  moderadaPor: { select: { id: true, nombreCompleto: true } },
}

export async function listar(filtros, { salto, limite }) {
  const donde = {}
  if (filtros.estado) donde.estado = filtros.estado
  if (filtros.sitioId) donde.sitioId = filtros.sitioId
  if (filtros.calificacion) donde.calificacion = filtros.calificacion
  if (filtros.texto) {
    donde.OR = [
      { comentario: { contains: filtros.texto } },
      { nombreVisitante: { contains: filtros.texto } },
    ]
  }

  const [filas, total] = await prisma.$transaction([
    prisma.resena.findMany({
      where: donde,
      select: SELECCION,
      /// Lo pendiente primero y lo más antiguo arriba: es una cola de trabajo.
      orderBy: [{ estado: 'asc' }, { fechaCreacion: 'asc' }],
      skip: salto,
      take: limite,
    }),
    prisma.resena.count({ where: donde }),
  ])

  return { filas, total }
}

export const porId = (id) => prisma.resena.findUnique({ where: { id }, select: SELECCION })

export const moderar = (id, estado, moderadaPorId) =>
  prisma.resena.update({ where: { id }, data: { estado, moderadaPorId }, select: SELECCION })

export const eliminar = (id) => prisma.resena.delete({ where: { id } })

export const contarPorEstado = () =>
  prisma.resena.groupBy({ by: ['estado'], _count: { estado: true }, orderBy: { estado: 'asc' } })

export const pendientes = () => prisma.resena.count({ where: { estado: 'PENDIENTE' } })

export { SELECCION }
