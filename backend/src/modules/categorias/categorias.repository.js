/** Acceso a datos de categorias. */

import prisma from '../../shared/lib/prisma.js'

/**
 * Categorias activas con el numero de sitios publicados de cada una.
 * El conteo se pide a la base y no se calcula en memoria: el mosaico de la
 * portada muestra «24 sitios» y ese dato tiene que ser el real.
 */
export const activas = (tipo = 'SITIO') =>
  prisma.categoria.findMany({
    where: { activa: true, tipo },
    orderBy: [{ orden: 'asc' }, { nombre: 'asc' }],
    include: {
      _count: { select: { sitios: { where: { estado: 'PUBLICADO' } } } },
    },
  })

export const porSlug = (slug) => prisma.categoria.findUnique({ where: { slug } })

export const porId = (id) => prisma.categoria.findUnique({ where: { id } })

export const todas = () => prisma.categoria.findMany({ orderBy: [{ orden: 'asc' }] })
