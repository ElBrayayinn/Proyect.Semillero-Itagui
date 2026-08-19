/** Acceso a datos de la agenda desde el panel. */

import prisma from '../../shared/lib/prisma.js'

const SELECCION_TABLA = {
  id: true,
  slug: true,
  titulo: true,
  fecha: true,
  horaInicio: true,
  duracionMinutos: true,
  todoElDia: true,
  categoriaEvento: true,
  entradaLibre: true,
  costo: true,
  estado: true,
  publicarEl: true,
  destacadoEnPortada: true,
  enviarAlBoletin: true,
  cierreDeVias: true,
  lugarTexto: true,
  requiereInscripcion: true,
  aforo: true,
  fechaActualizacion: true,
  imagenPortada: { select: { id: true, url: true, urlMiniatura: true, textoAlternativo: true } },
  sitio: { select: { id: true, slug: true, nombre: true, comuna: true } },
}

const CON_TODO = {
  imagenPortada: { select: { id: true, url: true, urlMiniatura: true, textoAlternativo: true } },
  sitio: {
    select: { id: true, slug: true, nombre: true, comuna: true, direccion: true, latitud: true, longitud: true },
  },
}

function condiciones(filtros = {}) {
  const donde = {}

  if (filtros.estado) donde.estado = filtros.estado
  if (filtros.categoria) donde.categoriaEvento = filtros.categoria
  if (filtros.sitioId) donde.sitioId = filtros.sitioId
  if (filtros.destacado !== undefined) donde.destacadoEnPortada = filtros.destacado
  if (filtros.desde || filtros.hasta) {
    donde.fecha = {}
    if (filtros.desde) donde.fecha.gte = filtros.desde
    if (filtros.hasta) donde.fecha.lte = filtros.hasta
  }
  if (filtros.texto) donde.titulo = { contains: filtros.texto }

  return donde
}

export async function listar(filtros, { salto, limite }) {
  const donde = condiciones(filtros)
  /// En el panel interesa lo que viene, no lo que pasó: por eso el orden
  /// descendente por defecto es distinto al del portal.
  const orden =
    filtros.orden === 'antiguos'
      ? [{ fecha: 'asc' }]
      : [{ fecha: 'desc' }, { horaInicio: 'desc' }]

  const [filas, total] = await prisma.$transaction([
    prisma.evento.findMany({
      where: donde,
      select: SELECCION_TABLA,
      orderBy: orden,
      skip: salto,
      take: limite,
    }),
    prisma.evento.count({ where: donde }),
  ])

  return { filas, total }
}

export const porId = (id) => prisma.evento.findUnique({ where: { id }, include: CON_TODO })

export const crear = (datos) => prisma.evento.create({ data: datos, include: CON_TODO })

export const actualizar = (id, datos) =>
  prisma.evento.update({ where: { id }, data: datos, include: CON_TODO })

export const eliminar = (id) => prisma.evento.delete({ where: { id } })

export const contarPorEstado = () =>
  prisma.evento.groupBy({ by: ['estado'], _count: { estado: true }, orderBy: { estado: 'asc' } })

/** Eventos que se publican solos y aún no lo han hecho. */
export const programadosPendientes = (ahora = new Date()) =>
  prisma.evento.count({ where: { estado: 'PROGRAMADO', publicarEl: { gt: ahora } } })

export { SELECCION_TABLA, CON_TODO }
