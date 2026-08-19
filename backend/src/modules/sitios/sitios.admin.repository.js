/**
 * Consultas del panel sobre el inventario.
 *
 * Van aparte de las publicas porque miran la misma tabla con otros ojos: aqui
 * si se ven los borradores, los archivados y el historial de versiones.
 */

import prisma from '../../shared/lib/prisma.js'

/** Fila de la tabla del panel. */
const SELECCION_TABLA = {
  id: true,
  slug: true,
  nombre: true,
  estado: true,
  comuna: true,
  destacado: true,
  version: true,
  calificacionPromedio: true,
  totalResenas: true,
  totalVisitas: true,
  fechaActualizacion: true,
  categoria: { select: { slug: true, nombre: true, color: true, icono: true } },
  imagenPortada: { select: { url: true, urlMiniatura: true, textoAlternativo: true } },
  autor: { select: { id: true, nombreCompleto: true } },
  _count: { select: { galeria: true, resenas: true, traducciones: true } },
}

/** Ficha completa para el editor, con todo lo editable. */
const CON_TODO = {
  categoria: { select: { id: true, slug: true, nombre: true, color: true, icono: true } },
  imagenPortada: { select: { id: true, url: true, urlMiniatura: true, textoAlternativo: true } },
  galeria: {
    orderBy: { orden: 'asc' },
    select: {
      orden: true,
      media: { select: { id: true, url: true, urlMiniatura: true, textoAlternativo: true } },
    },
  },
  traducciones: true,
  autor: { select: { id: true, nombreCompleto: true } },
}

export async function listar(filtros, { salto, limite }) {
  const donde = {}
  if (filtros.estado) donde.estado = filtros.estado
  if (filtros.categoriaId) donde.categoriaId = filtros.categoriaId
  if (filtros.comuna) donde.comuna = filtros.comuna
  if (filtros.destacado !== undefined) donde.destacado = filtros.destacado
  if (filtros.sinTraducir) donde.traducciones = { none: { idioma: 'EN' } }
  if (filtros.texto) {
    donde.OR = [
      { nombre: { contains: filtros.texto } },
      { entradilla: { contains: filtros.texto } },
      { slug: { contains: filtros.texto } },
    ]
  }

  const [filas, total] = await prisma.$transaction([
    prisma.sitio.findMany({
      where: donde,
      select: SELECCION_TABLA,
      orderBy: filtros.orden === 'nombre' ? { nombre: 'asc' } : { fechaActualizacion: 'desc' },
      skip: salto,
      take: limite,
    }),
    prisma.sitio.count({ where: donde }),
  ])

  return { filas, total }
}

export const porId = (id) => prisma.sitio.findUnique({ where: { id }, include: CON_TODO })

export const contarPorEstado = () =>
  prisma.sitio.groupBy({ by: ['estado'], _count: { estado: true }, orderBy: { estado: 'asc' } })

/** Cuantas fichas tienen traduccion al ingles publicada. */
export async function cobertura() {
  const [total, traducidos] = await prisma.$transaction([
    prisma.sitio.count({ where: { estado: 'PUBLICADO' } }),
    prisma.sitio.count({
      where: { estado: 'PUBLICADO', traducciones: { some: { idioma: 'EN', estado: 'PUBLICADO' } } },
    }),
  ])
  return { total, traducidos }
}

/**
 * Crea o actualiza el sitio y guarda su version, todo junto.
 *
 * El historial no es opcional ni «best effort»: si la version no se puede
 * escribir, tampoco se guarda el cambio. Un editor que restaura una version
 * necesita que el historial este completo.
 */
export function guardarConVersion({ id, datos, galeria, autorId, resumenCambio }) {
  return prisma.$transaction(async (tx) => {
    const sitio = id
      ? await tx.sitio.update({ where: { id }, data: datos })
      : await tx.sitio.create({ data: { ...datos, autorId } })

    if (galeria) {
      await tx.sitioMedia.deleteMany({ where: { sitioId: sitio.id } })
      if (galeria.length) {
        await tx.sitioMedia.createMany({
          data: galeria.map((mediaId, orden) => ({ sitioId: sitio.id, mediaId, orden })),
        })
      }
    }

    const version = id ? sitio.version + 1 : 1
    const completo = await tx.sitio.findUnique({ where: { id: sitio.id }, include: CON_TODO })

    await tx.sitio.update({ where: { id: sitio.id }, data: { version } })
    await tx.sitioVersion.create({
      data: {
        sitioId: sitio.id,
        version,
        contenido: instantanea(completo),
        autorId,
        resumenCambio,
      },
    })

    return tx.sitio.findUnique({ where: { id: sitio.id }, include: CON_TODO })
  })
}

/** Instantanea serializable de la ficha, para el historial. */
export function instantanea(sitio) {
  return {
    nombre: sitio.nombre,
    slug: sitio.slug,
    entradilla: sitio.entradilla,
    descripcionLarga: sitio.descripcionLarga,
    categoriaId: sitio.categoriaId,
    comuna: sitio.comuna,
    direccion: sitio.direccion,
    latitud: sitio.latitud == null ? null : Number(sitio.latitud),
    longitud: sitio.longitud == null ? null : Number(sitio.longitud),
    duracionSugerida: sitio.duracionSugerida,
    telefono: sitio.telefono,
    correo: sitio.correo,
    sitioWeb: sitio.sitioWeb,
    redes: sitio.redes,
    horarios: sitio.horarios,
    tarifas: sitio.tarifas,
    entradaLibre: sitio.entradaLibre,
    servicios: sitio.servicios,
    atributos: sitio.atributos,
    imagenPortadaId: sitio.imagenPortadaId,
    destacado: sitio.destacado,
    estado: sitio.estado,
    seoTitulo: sitio.seoTitulo,
    seoDescripcion: sitio.seoDescripcion,
    galeria: sitio.galeria?.map((g) => g.media.id) ?? [],
  }
}

export const versiones = (sitioId) =>
  prisma.sitioVersion.findMany({
    where: { sitioId },
    orderBy: { version: 'desc' },
    select: {
      version: true,
      resumenCambio: true,
      fechaCreacion: true,
      autor: { select: { id: true, nombreCompleto: true } },
    },
  })

export const version = (sitioId, version) =>
  prisma.sitioVersion.findUnique({ where: { sitioId_version: { sitioId, version } } })

export const cambiarEstado = (id, estado, extra = {}) =>
  prisma.sitio.update({ where: { id }, data: { estado, ...extra }, include: CON_TODO })

export const eliminar = (id) => prisma.sitio.delete({ where: { id } })

/** Traduccion al ingles de una ficha. */
export const guardarTraduccion = (sitioId, idioma, datos) =>
  prisma.sitioTraduccion.upsert({
    where: { sitioId_idioma: { sitioId, idioma } },
    update: datos,
    create: { sitioId, idioma, ...datos },
  })

export { SELECCION_TABLA, CON_TODO }
