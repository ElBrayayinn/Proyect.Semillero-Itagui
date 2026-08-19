/** Acceso a datos de los suscriptores del boletin. */

import prisma from '../../shared/lib/prisma.js'

export const porCorreo = (correo) => prisma.suscriptorBoletin.findUnique({ where: { correo } })

export const porToken = (tokenBaja) =>
  prisma.suscriptorBoletin.findUnique({ where: { tokenBaja } })

export const crear = ({ correo, tokenBaja }) =>
  prisma.suscriptorBoletin.create({ data: { correo, tokenBaja } })

/**
 * Reactiva a quien ya se habia dado de baja.
 *
 * El token se renueva: el de la baja anterior pudo quedar en un correo viejo o
 * en el historial de un navegador compartido, y no debe volver a servir.
 */
export const reactivar = ({ id, tokenBaja }) =>
  prisma.suscriptorBoletin.update({
    where: { id },
    data: { activo: true, tokenBaja, fechaBaja: null, fechaSuscripcion: new Date() },
  })

export const darDeBaja = (id) =>
  prisma.suscriptorBoletin.update({
    where: { id },
    data: { activo: false, fechaBaja: new Date() },
  })

/** Destinatarios del envio semanal. */
export const activos = () =>
  prisma.suscriptorBoletin.findMany({
    where: { activo: true },
    select: { correo: true, tokenBaja: true },
    orderBy: { fechaSuscripcion: 'asc' },
  })
