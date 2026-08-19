/** Acceso a datos de las cuentas del panel. */

import prisma from '../../shared/lib/prisma.js'

/** Nunca sale el hash ni los tokens: solo lo que el panel muestra. */
const SELECCION = {
  id: true,
  nombreCompleto: true,
  correo: true,
  rol: true,
  dependencia: true,
  activo: true,
  ultimoAcceso: true,
  invitacionExpira: true,
  hashContrasena: false,
  fechaCreacion: true,
  creadoPor: { select: { id: true, nombreCompleto: true } },
}

export async function listar(filtros, { salto, limite }) {
  const donde = {}
  if (filtros.rol) donde.rol = filtros.rol
  if (filtros.activo !== undefined) donde.activo = filtros.activo
  if (filtros.texto) {
    donde.OR = [
      { nombreCompleto: { contains: filtros.texto } },
      { correo: { contains: filtros.texto } },
      { dependencia: { contains: filtros.texto } },
    ]
  }

  const [filas, total] = await prisma.$transaction([
    prisma.usuario.findMany({
      where: donde,
      select: SELECCION,
      orderBy: [{ activo: 'desc' }, { nombreCompleto: 'asc' }],
      skip: salto,
      take: limite,
    }),
    prisma.usuario.count({ where: donde }),
  ])

  return { filas, total }
}

export const porId = (id) => prisma.usuario.findUnique({ where: { id }, select: SELECCION })

export const porCorreo = (correo) =>
  prisma.usuario.findUnique({ where: { correo: correo.toLowerCase() } })

export const crear = (datos) => prisma.usuario.create({ data: datos, select: SELECCION })

export const actualizar = (id, datos) =>
  prisma.usuario.update({ where: { id }, data: datos, select: SELECCION })

export const contarPorRol = () =>
  prisma.usuario.groupBy({
    by: ['rol'],
    where: { activo: true },
    _count: { rol: true },
    orderBy: { rol: 'asc' },
  })

/** Administradores activos: se cuenta antes de quitarle el rol al último. */
export const contarAdmins = () =>
  prisma.usuario.count({ where: { rol: 'ADMIN', activo: true } })

export const revocarSesionesDe = (usuarioId) =>
  prisma.sesionRefresco.updateMany({
    where: { usuarioId, revocada: false },
    data: { revocada: true },
  })

/**
 * Trabajo abierto de una cuenta. Se consulta antes de desactivar: dejar PQRS
 * asignadas a alguien que ya no entra al panel es perder el plazo.
 */
export async function cargaAbierta(usuarioId) {
  const [solicitudes, pqrs] = await prisma.$transaction([
    prisma.solicitudRegistro.count({
      where: { asignadoAId: usuarioId, estado: { in: ['NUEVA', 'EN_VERIFICACION', 'CORRECCION_SOLICITADA'] } },
    }),
    prisma.pqrs.count({
      where: { asignadoAId: usuarioId, estado: { in: ['RECIBIDA', 'ASIGNADA'] } },
    }),
  ])

  return { solicitudes, pqrs, total: solicitudes + pqrs }
}

export { SELECCION }
