/**
 * Consultas del buscador.
 *
 * Se busca con `contains` y no con los indices FULLTEXT de MySQL, aunque el
 * esquema los tenga. La razon es el diseno: el buscador del encabezado sugiere
 * desde el segundo caracter, y MySQL ignora por defecto las palabras de menos
 * de tres letras en una busqueda FULLTEXT —«Di» de Ditaires no encontraria
 * nada—. Con un inventario municipal (veinticuatro sitios, doce recorridos,
 * una agenda mensual) el LIKE es inmediato y, ademas, la colacion de la base
 * lo hace insensible a tildes y mayusculas: «itagui» encuentra «Itagüí».
 *
 * Los indices FULLTEXT siguen en el esquema porque el dia que el inventario
 * crezca lo suficiente, la migracion es cambiar este archivo y nada mas.
 */

import prisma from '../../shared/lib/prisma.js'
import { visiblePublicamente } from '../eventos/eventos.repository.js'

const PUBLICADO = { estado: 'PUBLICADO' }

/** Cuantos candidatos se traen por tipo antes de ordenar y paginar. */
export const TECHO_POR_TIPO = 60

export const sitios = (texto, limite = TECHO_POR_TIPO) =>
  prisma.sitio.findMany({
    where: {
      ...PUBLICADO,
      OR: [
        { nombre: { contains: texto } },
        { entradilla: { contains: texto } },
        { comuna: { contains: texto } },
        { direccion: { contains: texto } },
      ],
    },
    select: {
      id: true,
      slug: true,
      nombre: true,
      entradilla: true,
      comuna: true,
      destacado: true,
      calificacionPromedio: true,
      totalResenas: true,
      categoria: { select: { slug: true, nombre: true, icono: true, color: true } },
      imagenPortada: { select: { url: true, urlMiniatura: true, textoAlternativo: true } },
    },
    take: limite,
  })

export const eventos = (texto, limite = TECHO_POR_TIPO) =>
  prisma.evento.findMany({
    where: {
      ...visiblePublicamente(),
      OR: [{ titulo: { contains: texto } }, { lugarTexto: { contains: texto } }],
    },
    select: {
      id: true,
      slug: true,
      titulo: true,
      descripcion: true,
      fecha: true,
      horaInicio: true,
      todoElDia: true,
      estado: true,
      categoriaEvento: true,
      entradaLibre: true,
      imagenPortada: { select: { url: true, urlMiniatura: true, textoAlternativo: true } },
      sitio: { select: { slug: true, nombre: true, comuna: true } },
    },
    take: limite,
  })

export const recorridos = (texto, limite = TECHO_POR_TIPO) =>
  prisma.recorrido.findMany({
    where: {
      ...PUBLICADO,
      OR: [{ nombre: { contains: texto } }, { descripcion: { contains: texto } }],
    },
    select: {
      id: true,
      slug: true,
      nombre: true,
      descripcion: true,
      tipo: true,
      dificultad: true,
      destacado: true,
      duracionDeclaradaMinutos: true,
      imagenPortada: { select: { url: true, urlMiniatura: true, textoAlternativo: true } },
      _count: { select: { paradas: true } },
    },
    take: limite,
  })

/** Categorias que coinciden: sirven de atajo en el panel de sugerencias. */
export const categorias = (texto, limite = 4) =>
  prisma.categoria.findMany({
    where: { activa: true, tipo: 'SITIO', nombre: { contains: texto } },
    select: { slug: true, nombre: true, icono: true, color: true },
    take: limite,
  })

/** Comunas que coinciden, con cuantos sitios tienen. */
export async function comunas(texto, limite = 3) {
  const filas = await prisma.sitio.groupBy({
    by: ['comuna'],
    where: { ...PUBLICADO, comuna: { contains: texto } },
    _count: { _all: true },
    /// Un groupBy con `take` exige orden explicito; sin el, Prisma rechaza la consulta.
    orderBy: { comuna: 'asc' },
    take: limite,
  })
  return filas.filter((f) => f.comuna)
}
