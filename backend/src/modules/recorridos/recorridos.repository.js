/** Acceso a datos de los recorridos curados. */

import prisma from '../../shared/lib/prisma.js'

const PUBLICADO = { estado: 'PUBLICADO' }

/** Columnas de la tarjeta del listado de recorridos. */
const SELECCION_TARJETA = {
  id: true,
  slug: true,
  nombre: true,
  descripcion: true,
  tipo: true,
  dificultad: true,
  duracionDeclaradaMinutos: true,
  duracionCalculadaMinutos: true,
  distanciaCalculadaMetros: true,
  ofreceGuia: true,
  destacado: true,
  imagenPortada: { select: { url: true, urlMiniatura: true, textoAlternativo: true } },
  _count: { select: { paradas: true } },
}

/**
 * Listado de recorridos publicados.
 *
 * La accesibilidad no se puede filtrar en SQL —depende de que *todas* las
 * paradas sean accesibles— asi que la consulta trae las banderas de servicio
 * de cada parada y el service decide. Son doce recorridos: cabe de sobra.
 */
export async function listar(filtros = {}) {
  const donde = { ...PUBLICADO }
  if (filtros.tipo) donde.tipo = filtros.tipo
  if (filtros.dificultad) donde.dificultad = filtros.dificultad
  if (filtros.destacado !== undefined) donde.destacado = filtros.destacado

  return prisma.recorrido.findMany({
    where: donde,
    select: {
      ...SELECCION_TARJETA,
      paradas: {
        select: { sitio: { select: { servicios: true } } },
      },
    },
    orderBy: [{ destacado: 'desc' }, { nombre: 'asc' }],
  })
}

/** Ficha completa con las paradas ordenadas y sus sitios expandidos. */
export const porSlug = (slug) =>
  prisma.recorrido.findFirst({
    where: { slug, ...PUBLICADO },
    include: {
      imagenPortada: { select: { url: true, urlMiniatura: true, textoAlternativo: true } },
      paradas: {
        orderBy: { orden: 'asc' },
        select: {
          orden: true,
          tiempoEstanciaMinutos: true,
          notas: true,
          sitio: {
            select: {
              id: true,
              slug: true,
              nombre: true,
              entradilla: true,
              comuna: true,
              direccion: true,
              latitud: true,
              longitud: true,
              horarios: true,
              servicios: true,
              entradaLibre: true,
              tarifas: true,
              calificacionPromedio: true,
              totalResenas: true,
              categoria: { select: { slug: true, nombre: true, icono: true, color: true } },
              imagenPortada: { select: { url: true, urlMiniatura: true, textoAlternativo: true } },
            },
          },
        },
      },
    },
  })

export { SELECCION_TARJETA }
