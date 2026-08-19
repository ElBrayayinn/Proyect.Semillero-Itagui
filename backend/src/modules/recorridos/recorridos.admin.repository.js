/** Acceso a datos de los recorridos desde el panel. */

import prisma from '../../shared/lib/prisma.js'

const PARADAS = {
  orderBy: { orden: 'asc' },
  select: {
    id: true,
    orden: true,
    tiempoEstanciaMinutos: true,
    notas: true,
    sitio: {
      select: {
        id: true,
        slug: true,
        nombre: true,
        estado: true,
        comuna: true,
        direccion: true,
        latitud: true,
        longitud: true,
        horarios: true,
        servicios: true,
        duracionSugerida: true,
        imagenPortada: { select: { url: true, urlMiniatura: true, textoAlternativo: true } },
      },
    },
  },
}

const CON_TODO = {
  imagenPortada: { select: { id: true, url: true, urlMiniatura: true, textoAlternativo: true } },
  paradas: PARADAS,
}

export async function listar(filtros, { salto, limite }) {
  const donde = {}
  if (filtros.estado) donde.estado = filtros.estado
  if (filtros.tipo) donde.tipo = filtros.tipo
  if (filtros.dificultad) donde.dificultad = filtros.dificultad
  if (filtros.destacado !== undefined) donde.destacado = filtros.destacado
  if (filtros.texto) donde.nombre = { contains: filtros.texto }

  const [filas, total] = await prisma.$transaction([
    prisma.recorrido.findMany({
      where: donde,
      include: {
        imagenPortada: { select: { url: true, urlMiniatura: true, textoAlternativo: true } },
        _count: { select: { paradas: true } },
      },
      orderBy: [{ destacado: 'desc' }, { nombre: 'asc' }],
      skip: salto,
      take: limite,
    }),
    prisma.recorrido.count({ where: donde }),
  ])

  return { filas, total }
}

export const porId = (id) => prisma.recorrido.findUnique({ where: { id }, include: CON_TODO })

export const contarPorEstado = () =>
  prisma.recorrido.groupBy({ by: ['estado'], _count: { estado: true }, orderBy: { estado: 'asc' } })

/**
 * Crea o actualiza el recorrido con sus paradas.
 *
 * Las paradas se reemplazan en bloque dentro de la misma transaccion: el
 * indice `(recorridoId, orden)` es unico, asi que actualizar de a una dejaria
 * colisiones a medio camino.
 */
export function guardar({ id, datos, paradas }) {
  return prisma.$transaction(async (tx) => {
    const recorrido = id
      ? await tx.recorrido.update({ where: { id }, data: datos })
      : await tx.recorrido.create({ data: datos })

    if (paradas) {
      await tx.recorridoParada.deleteMany({ where: { recorridoId: recorrido.id } })
      if (paradas.length) {
        await tx.recorridoParada.createMany({
          data: paradas.map((parada, indice) => ({
            recorridoId: recorrido.id,
            sitioId: parada.sitioId,
            orden: indice + 1,
            tiempoEstanciaMinutos: parada.tiempoEstanciaMinutos ?? 30,
            notas: parada.notas ?? null,
          })),
        })
      }
    }

    return tx.recorrido.findUnique({ where: { id: recorrido.id }, include: CON_TODO })
  })
}

/** Guarda el cálculo de distancia y tiempos reales. */
export const guardarCalculo = (id, calculo) =>
  prisma.recorrido.update({ where: { id }, data: calculo, include: CON_TODO })

export const cambiarEstado = (id, estado) =>
  prisma.recorrido.update({ where: { id }, data: { estado }, include: CON_TODO })

export const eliminar = (id) => prisma.recorrido.delete({ where: { id } })

export const sitiosPorId = (ids) =>
  prisma.sitio.findMany({
    where: { id: { in: ids } },
    select: { id: true, nombre: true, estado: true, latitud: true, longitud: true },
  })

export { CON_TODO }
