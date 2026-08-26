/**
 * Acceso a datos del inventario de sitios.
 *
 * Aqui se arman las consultas y se decide que columnas viajan. La regla de la
 * tarjeta contra la ficha empieza en este archivo: el listado no selecciona la
 * descripcion larga, ni la galeria, ni el contacto. No es una optimizacion
 * cosmetica —son veinticuatro fichas con HTML largo— sino la diferencia entre
 * un mosaico que carga en el celular y uno que no.
 */

import prisma from '../../shared/lib/prisma.js'

/** Solo lo publicado sale al portal. Nunca borradores, revisiones ni archivados. */
const PUBLICADO = { estado: 'PUBLICADO' }

/** Columnas de la tarjeta del mosaico. */
export const SELECCION_TARJETA = {
  id: true,
  slug: true,
  nombre: true,
  entradilla: true,
  comuna: true,
  destacado: true,
  entradaLibre: true,
  calificacionPromedio: true,
  totalResenas: true,
  latitud: true,
  longitud: true,
  /// Los horarios viajan porque `abiertoAhora` se resuelve en el servidor.
  horarios: true,
  servicios: true,
  /// Pesa poco y las tarjetas de «dormir y comer» muestran precio y cocina.
  atributos: true,
  categoria: { select: { slug: true, nombre: true, icono: true, color: true } },
  imagenPortada: { select: { url: true, urlMiniatura: true, textoAlternativo: true, credito: true } },
}

/** Traduce los filtros del portal a una consulta de Prisma. */
function condiciones(filtros = {}) {
  const donde = { ...PUBLICADO }

  if (filtros.categoria) donde.categoria = { slug: filtros.categoria }
  if (filtros.categorias?.length) donde.categoria = { slug: { in: filtros.categorias } }
  if (filtros.comuna) donde.comuna = filtros.comuna
  if (filtros.destacado !== undefined) donde.destacado = filtros.destacado
  if (filtros.entradaLibre !== undefined) donde.entradaLibre = filtros.entradaLibre
  if (filtros.excluirId) donde.id = { not: filtros.excluirId }

  // Accesible en silla de ruedas: bandera dentro del JSON de servicios.
  if (filtros.accesible) donde.servicios = { path: '$.accesibleEnSilla', equals: true }

  // Texto libre del buscador de la vista de sitios. La colacion de MySQL es
  // insensible a mayusculas y tildes, asi que «ditaires» encuentra «Ditaires».
  if (filtros.texto) {
    donde.OR = [
      { nombre: { contains: filtros.texto } },
      { entradilla: { contains: filtros.texto } },
      { comuna: { contains: filtros.texto } },
    ]
  }

  // Filtros propios de alojamiento y gastronomia, guardados en `atributos`.
  const atributos = []
  if (filtros.precioMax != null) {
    atributos.push({ atributos: { path: '$.precioDesde', lte: filtros.precioMax } })
  }
  if (filtros.tipoCocina) {
    atributos.push({ atributos: { path: '$.tipoCocina', string_contains: filtros.tipoCocina } })
  }
  if (filtros.rangoPrecio) {
    atributos.push({ atributos: { path: '$.rangoPrecio', equals: filtros.rangoPrecio } })
  }
  for (const servicio of filtros.servicios ?? []) {
    atributos.push({ servicios: { path: `$.${servicio}`, equals: true } })
  }
  if (atributos.length) donde.AND = atributos

  return donde
}

/** Orden del mosaico: primero lo destacado, luego lo mejor calificado. */
const ORDEN_LISTADO = [
  { destacado: 'desc' },
  { calificacionPromedio: 'desc' },
  { nombre: 'asc' },
]

/**
 * Listado paginado de tarjetas.
 * @returns {Promise<{filas:Array, total:number}>}
 */
export async function listar(filtros, { salto, limite }) {
  const donde = condiciones(filtros)

  const [filas, total] = await prisma.$transaction([
    prisma.sitio.findMany({
      where: donde,
      select: SELECCION_TARJETA,
      orderBy: ORDEN_LISTADO,
      skip: salto,
      take: limite,
    }),
    prisma.sitio.count({ where: donde }),
  ])

  return { filas, total }
}

/** Ficha completa por slug, con todo lo que la vista de detalle necesita. */
export const porSlug = (slug) =>
  prisma.sitio.findFirst({
    where: { slug, ...PUBLICADO },
    include: {
      categoria: { select: { slug: true, nombre: true, icono: true, color: true } },
      imagenPortada: { select: { url: true, urlMiniatura: true, textoAlternativo: true, credito: true } },
      galeria: {
        orderBy: { orden: 'asc' },
        select: {
          orden: true,
          media: {
            select: { id: true, url: true, urlMiniatura: true, textoAlternativo: true, credito: true },
          },
        },
      },
      traducciones: { where: { idioma: 'EN', estado: 'PUBLICADO' }, select: { idioma: true } },
    },
  })

/** Existencia y coordenadas, sin traer la ficha entera. */
export const ubicacionPorSlug = (slug) =>
  prisma.sitio.findFirst({
    where: { slug, ...PUBLICADO },
    select: { id: true, slug: true, nombre: true, latitud: true, longitud: true },
  })

/** Capa ligera del mapa: lo minimo para pintar un marcador. */
export const paraMapa = () =>
  prisma.sitio.findMany({
    where: { ...PUBLICADO, latitud: { not: null }, longitud: { not: null } },
    select: {
      id: true,
      slug: true,
      nombre: true,
      latitud: true,
      longitud: true,
      comuna: true,
      entradaLibre: true,
      categoria: { select: { slug: true, nombre: true, color: true, icono: true } },
    },
    orderBy: { nombre: 'asc' },
  })

/**
 * Candidatos a «sitio cercano» dentro de un recuadro geografico. El recuadro
 * lo resuelve la base; la distancia real la calcula el service, porque el
 * haversine no cabe en un indice.
 */
export const enRecuadro = ({ latMin, latMax, lngMin, lngMax }, excluirId) =>
  prisma.sitio.findMany({
    where: {
      ...PUBLICADO,
      id: excluirId ? { not: excluirId } : undefined,
      latitud: { gte: latMin, lte: latMax },
      longitud: { gte: lngMin, lte: lngMax },
    },
    select: SELECCION_TARJETA,
  })

/** Recorridos publicados que incluyen este sitio, para la ficha. */
export const recorridosDelSitio = (sitioId) =>
  prisma.recorridoParada.findMany({
    where: { sitioId, recorrido: { estado: 'PUBLICADO' } },
    select: {
      orden: true,
      recorrido: {
        select: {
          slug: true,
          nombre: true,
          tipo: true,
          dificultad: true,
          duracionDeclaradaMinutos: true,
        },
      },
    },
    orderBy: { recorrido: { nombre: 'asc' } },
  })

/** Próximos eventos que ocurren en este sitio. */
export const eventosDelSitio = (sitioId, desde) =>
  prisma.evento.findMany({
    where: {
      sitioId,
      fecha: { gte: desde },
      OR: [{ estado: 'PUBLICADO' }, { estado: 'CANCELADO' }],
    },
    select: {
      slug: true,
      titulo: true,
      fecha: true,
      horaInicio: true,
      estado: true,
      categoriaEvento: true,
      entradaLibre: true,
    },
    orderBy: { fecha: 'asc' },
    take: 3,
  })

/** Comunas con sitios publicados, para el filtro del explorador. */
export async function comunas() {
  const filas = await prisma.sitio.groupBy({
    by: ['comuna'],
    where: { ...PUBLICADO, comuna: { not: null } },
    _count: { _all: true },
    orderBy: { comuna: 'asc' },
  })
  return filas.map((f) => ({ comuna: f.comuna, totalSitios: f._count._all }))
}

/** Suma una visita a la ficha. No espera a nadie ni bloquea la respuesta. */
export const sumarVisita = (id) =>
  prisma.sitio.update({ where: { id }, data: { totalVisitas: { increment: 1 } } })

/**
 * Crea el sitio que nace de una solicitud aprobada.
 *
 * Nace en BORRADOR y nunca se publica solo: un comercio aprobado todavia
 * necesita que un editor le escriba la ficha. Recibe el cliente de la
 * transaccion porque el alta del sitio y la resolucion de la solicitud tienen
 * que ocurrir juntas o no ocurrir.
 *
 * @param {import('@prisma/client').Prisma.TransactionClient} tx
 */
export const crearBorradorDesdeSolicitud = (tx, datos) =>
  tx.sitio.create({ data: { ...datos, estado: 'BORRADOR' }, select: { id: true, slug: true, nombre: true } })

/** ¿Existe ya ese slug? Lo consulta el alta desde solicitudes. */
export const existeSlug = (tx, slug) =>
  (tx ?? prisma).sitio.findUnique({ where: { slug }, select: { id: true } })
