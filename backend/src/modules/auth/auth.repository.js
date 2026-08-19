/**
 * Acceso a datos de autenticacion: cuentas del panel y sesiones de refresco.
 * Es el unico archivo del modulo que habla con Prisma.
 */

import prisma from '../../shared/lib/prisma.js'

/** Campos que el service puede devolver hacia afuera. Nunca el hash. */
export const CAMPOS_PUBLICOS = {
  id: true,
  nombreCompleto: true,
  correo: true,
  rol: true,
  dependencia: true,
  activo: true,
  ultimoAcceso: true,
  fechaCreacion: true,
}

export const buscarPorCorreo = (correo) =>
  prisma.usuario.findUnique({ where: { correo: correo.toLowerCase() } })

export const buscarPorId = (id) => prisma.usuario.findUnique({ where: { id } })

/** Version ligera para el middleware: se llama en cada peticion autenticada. */
export const buscarActivoPorId = (id) =>
  prisma.usuario.findFirst({
    where: { id, activo: true },
    select: { ...CAMPOS_PUBLICOS, hashContrasena: false },
  })

export const buscarPorTokenInvitacion = (invitacionToken) =>
  prisma.usuario.findUnique({ where: { invitacionToken } })

export const buscarPorTokenRecuperacion = (recuperacionToken) =>
  prisma.usuario.findUnique({ where: { recuperacionToken } })

export const actualizar = (id, datos) => prisma.usuario.update({ where: { id }, data: datos })

export const marcarAcceso = (id) =>
  prisma.usuario.update({ where: { id }, data: { ultimoAcceso: new Date() } })

// --- Sesiones de refresco -------------------------------------------------

export const crearSesion = (datos) => prisma.sesionRefresco.create({ data: datos })

export const buscarSesionVigente = (hashToken) =>
  prisma.sesionRefresco.findFirst({
    where: { hashToken, revocada: false, expira: { gt: new Date() } },
    include: { usuario: true },
  })

export const revocarSesion = (id) =>
  prisma.sesionRefresco.update({ where: { id }, data: { revocada: true } })

export const revocarSesionesDe = (usuarioId) =>
  prisma.sesionRefresco.updateMany({ where: { usuarioId, revocada: false }, data: { revocada: true } })

/** Higiene: las sesiones vencidas no sirven ni para auditar. */
export const purgarSesionesVencidas = () =>
  prisma.sesionRefresco.deleteMany({ where: { expira: { lt: new Date() } } })
