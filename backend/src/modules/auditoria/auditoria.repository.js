/** Acceso a datos del registro de auditoría. */

import prisma from '../../shared/lib/prisma.js'

const SELECCION = {
  id: true,
  accion: true,
  entidad: true,
  entidadId: true,
  cambios: true,
  ip: true,
  fecha: true,
  usuario: { select: { id: true, nombreCompleto: true, correo: true, rol: true } },
}

function condiciones(filtros = {}) {
  const donde = {}
  if (filtros.usuarioId) donde.usuarioId = filtros.usuarioId
  if (filtros.entidad) donde.entidad = filtros.entidad
  if (filtros.entidadId) donde.entidadId = String(filtros.entidadId)
  if (filtros.accion) donde.accion = filtros.accion
  if (filtros.desde || filtros.hasta) {
    donde.fecha = {}
    if (filtros.desde) donde.fecha.gte = filtros.desde
    if (filtros.hasta) donde.fecha.lte = filtros.hasta
  }
  return donde
}

export async function listar(filtros, { salto, limite }) {
  const donde = condiciones(filtros)

  const [filas, total] = await prisma.$transaction([
    prisma.registroAuditoria.findMany({
      where: donde,
      select: SELECCION,
      orderBy: { fecha: 'desc' },
      skip: salto,
      take: limite,
    }),
    prisma.registroAuditoria.count({ where: donde }),
  ])

  return { filas, total }
}

/** Últimos movimientos, para la tarjeta de actividad del resumen. */
export const recientes = (limite = 10) =>
  prisma.registroAuditoria.findMany({
    select: SELECCION,
    orderBy: { fecha: 'desc' },
    take: limite,
  })

/** Valores presentes en el registro, para armar los desplegables del filtro. */
export const entidades = () =>
  prisma.registroAuditoria.groupBy({
    by: ['entidad'],
    _count: { entidad: true },
    orderBy: { entidad: 'asc' },
  })

export const acciones = () =>
  prisma.registroAuditoria.groupBy({
    by: ['accion'],
    _count: { accion: true },
    orderBy: { accion: 'asc' },
  })

export { SELECCION }
