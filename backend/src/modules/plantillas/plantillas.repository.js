/** Acceso a datos de las plantillas de respuesta de PQRS. */

import prisma from '../../shared/lib/prisma.js'

const SELECCION = {
  id: true,
  nombre: true,
  cuerpo: true,
  tipoAplicable: true,
  activa: true,
  fechaActualizacion: true,
}

export const listar = (filtros = {}) =>
  prisma.plantillaRespuesta.findMany({
    where: {
      ...(filtros.activa === undefined ? {} : { activa: filtros.activa }),
      ...(filtros.tipo ? { OR: [{ tipoAplicable: null }, { tipoAplicable: filtros.tipo }] } : {}),
      ...(filtros.texto
        ? { OR: [{ nombre: { contains: filtros.texto } }, { cuerpo: { contains: filtros.texto } }] }
        : {}),
    },
    select: SELECCION,
    orderBy: [{ activa: 'desc' }, { nombre: 'asc' }],
  })

export const porId = (id) =>
  prisma.plantillaRespuesta.findUnique({ where: { id }, select: SELECCION })

export const porNombre = (nombre) =>
  prisma.plantillaRespuesta.findFirst({ where: { nombre }, select: SELECCION })

export const crear = (datos) => prisma.plantillaRespuesta.create({ data: datos, select: SELECCION })

export const actualizar = (id, datos) =>
  prisma.plantillaRespuesta.update({ where: { id }, data: datos, select: SELECCION })

export const eliminar = (id) => prisma.plantillaRespuesta.delete({ where: { id } })

export { SELECCION }
