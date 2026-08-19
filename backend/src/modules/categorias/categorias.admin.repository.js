/** Acceso a datos de categorias desde el panel. */

import prisma from '../../shared/lib/prisma.js'

const CON_CONTEO = {
  _count: { select: { sitios: true, solicitudes: true } },
}

export const listar = (tipo) =>
  prisma.categoria.findMany({
    where: tipo ? { tipo } : undefined,
    orderBy: [{ tipo: 'asc' }, { orden: 'asc' }, { nombre: 'asc' }],
    include: CON_CONTEO,
  })

export const porId = (id) => prisma.categoria.findUnique({ where: { id }, include: CON_CONTEO })

export const crear = (datos) => prisma.categoria.create({ data: datos, include: CON_CONTEO })

export const actualizar = (id, datos) =>
  prisma.categoria.update({ where: { id }, data: datos, include: CON_CONTEO })

export const eliminar = (id) => prisma.categoria.delete({ where: { id } })

/** Reordenamiento por arrastre: todas las posiciones en una transaccion. */
export const reordenar = (posiciones) =>
  prisma.$transaction(
    posiciones.map(({ id, orden }) => prisma.categoria.update({ where: { id }, data: { orden } })),
  )

export const siguienteOrden = async (tipo) => {
  const ultima = await prisma.categoria.findFirst({
    where: { tipo },
    orderBy: { orden: 'desc' },
    select: { orden: true },
  })
  return (ultima?.orden ?? 0) + 1
}
