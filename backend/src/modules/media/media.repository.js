/** Acceso a datos del banco de imagenes y documentos. */

import prisma from '../../shared/lib/prisma.js'

const SELECCION = {
  id: true,
  url: true,
  urlMiniatura: true,
  nombreArchivo: true,
  mimeType: true,
  tamanoBytes: true,
  ancho: true,
  alto: true,
  tipo: true,
  textoAlternativo: true,
  categoriaGaleria: true,
  credito: true,
  anio: true,
  esKitPrensa: true,
  fechaCreacion: true,
  coleccion: { select: { id: true, nombre: true } },
  subidoPor: { select: { id: true, nombreCompleto: true } },
}

export async function listar(filtros, { salto, limite }) {
  const donde = {}
  if (filtros.tipo) donde.tipo = filtros.tipo
  if (filtros.coleccionId) donde.coleccionId = filtros.coleccionId
  if (filtros.categoria) donde.categoriaGaleria = filtros.categoria
  if (filtros.kitPrensa !== undefined) donde.esKitPrensa = filtros.kitPrensa
  /// «Sin alt» es la lista de trabajo de accesibilidad del panel.
  if (filtros.sinAlt) donde.textoAlternativo = null
  if (filtros.texto) {
    donde.OR = [
      { nombreArchivo: { contains: filtros.texto } },
      { textoAlternativo: { contains: filtros.texto } },
      { credito: { contains: filtros.texto } },
    ]
  }

  const [filas, total] = await prisma.$transaction([
    prisma.media.findMany({
      where: donde,
      select: SELECCION,
      orderBy: { fechaCreacion: 'desc' },
      skip: salto,
      take: limite,
    }),
    prisma.media.count({ where: donde }),
  ])

  return { filas, total }
}

export const porId = (id) => prisma.media.findUnique({ where: { id }, select: SELECCION })

export const crearVarios = (filas) =>
  prisma.$transaction(filas.map((datos) => prisma.media.create({ data: datos, select: SELECCION })))

export const actualizar = (id, datos) =>
  prisma.media.update({ where: { id }, data: datos, select: SELECCION })

export const eliminar = (id) => prisma.media.delete({ where: { id } })

/** Peso total declarado y numero de archivos. */
export async function consumo() {
  const resumen = await prisma.media.aggregate({ _sum: { tamanoBytes: true }, _count: { _all: true } })
  return { bytes: resumen._sum.tamanoBytes ?? 0, archivos: resumen._count._all }
}

export const sinAlt = () => prisma.media.count({ where: { textoAlternativo: null, tipo: 'FOTOGRAFIA' } })

/**
 * Donde se usa un archivo.
 *
 * Se consulta antes de borrar y se muestra en el panel: nadie deberia
 * descubrir que una foto estaba en uso *despues* de eliminarla.
 */
export async function usos(mediaId) {
  const [portadaSitios, enSitios, portadaEventos, portadaRecorridos, portadaColecciones, enSolicitudes, enPqrs, enAportes] =
    await prisma.$transaction([
      prisma.sitio.findMany({
        where: { imagenPortadaId: mediaId },
        select: { id: true, slug: true, nombre: true, estado: true },
      }),
      prisma.sitioMedia.findMany({
        where: { mediaId },
        select: { sitio: { select: { id: true, slug: true, nombre: true, estado: true } } },
      }),
      prisma.evento.findMany({
        where: { imagenPortadaId: mediaId },
        select: { id: true, slug: true, titulo: true, estado: true },
      }),
      prisma.recorrido.findMany({
        where: { imagenPortadaId: mediaId },
        select: { id: true, slug: true, nombre: true, estado: true },
      }),
      prisma.coleccion.findMany({ where: { portadaMediaId: mediaId }, select: { id: true, nombre: true } }),
      prisma.solicitudMedia.count({ where: { mediaId } }),
      prisma.pqrsMedia.count({ where: { mediaId } }),
      prisma.aporteMedia.count({ where: { mediaId } }),
    ])

  return {
    portadaSitios,
    enSitios: enSitios.map((s) => s.sitio),
    portadaEventos,
    portadaRecorridos,
    portadaColecciones,
    enSolicitudes,
    enPqrs,
    enAportes,
  }
}

// --- Colecciones ----------------------------------------------------------

export const colecciones = () =>
  prisma.coleccion.findMany({
    select: {
      id: true,
      nombre: true,
      descripcion: true,
      portadaMedia: { select: { id: true, url: true, urlMiniatura: true } },
      _count: { select: { archivos: true } },
    },
    orderBy: { nombre: 'asc' },
  })

export const crearColeccion = (datos) => prisma.coleccion.create({ data: datos })

export const actualizarColeccion = (id, datos) =>
  prisma.coleccion.update({ where: { id }, data: datos })

export const eliminarColeccion = (id) => prisma.coleccion.delete({ where: { id } })

export const contarEnColeccion = (coleccionId) => prisma.media.count({ where: { coleccionId } })

export { SELECCION }
