/** Acceso a datos del planificador y de «Mi recorrido». */

import prisma from '../../shared/lib/prisma.js'

/** Lo que el algoritmo necesita saber de un sitio para meterlo en un plan. */
const SELECCION_CANDIDATO = {
  id: true,
  slug: true,
  nombre: true,
  entradilla: true,
  comuna: true,
  direccion: true,
  latitud: true,
  longitud: true,
  horarios: true,
  tarifas: true,
  entradaLibre: true,
  servicios: true,
  atributos: true,
  duracionSugerida: true,
  destacado: true,
  calificacionPromedio: true,
  totalResenas: true,
  categoria: { select: { slug: true, nombre: true, icono: true, color: true } },
  imagenPortada: { select: { url: true, urlMiniatura: true, textoAlternativo: true } },
}

const PUBLICADO_Y_UBICADO = {
  estado: 'PUBLICADO',
  latitud: { not: null },
  longitud: { not: null },
}

/**
 * Candidatos para el plan.
 *
 * Se piden mas de los que caben —el algoritmo descarta por horario, por
 * accesibilidad y por tiempo— y se ordenan por lo mejor valorado, para que si
 * sobran candidatos se queden los que valen la pena.
 */
export const candidatos = ({ categorias, comuna, excluir = [] }, limite = 40) =>
  prisma.sitio.findMany({
    where: {
      ...PUBLICADO_Y_UBICADO,
      ...(categorias?.length ? { categoria: { slug: { in: categorias } } } : {}),
      ...(comuna ? { comuna } : {}),
      ...(excluir.length ? { id: { notIn: excluir } } : {}),
    },
    select: SELECCION_CANDIDATO,
    orderBy: [{ destacado: 'desc' }, { calificacionPromedio: 'desc' }, { totalVisitas: 'desc' }],
    take: limite,
  })

/** Sitios de comer, para las paradas de almuerzo y café. */
export const paraComer = (comuna, limite = 12) =>
  prisma.sitio.findMany({
    where: { ...PUBLICADO_Y_UBICADO, categoria: { slug: 'gastronomia' }, ...(comuna ? { comuna } : {}) },
    select: SELECCION_CANDIDATO,
    orderBy: [{ calificacionPromedio: 'desc' }],
    take: limite,
  })

export const porIds = (ids) =>
  prisma.sitio.findMany({
    where: { id: { in: ids }, estado: 'PUBLICADO' },
    select: SELECCION_CANDIDATO,
  })

/**
 * Eventos de ese dia en esos sitios.
 *
 * Es lo que permite avisar de que a las doce hay misa: sin esto el plan
 * mandaria al visitante a una iglesia llena.
 */
export const eventosDelDia = (sitioIds, desde, hasta) =>
  prisma.evento.findMany({
    where: {
      sitioId: { in: sitioIds },
      fecha: { gte: desde, lte: hasta },
      OR: [{ estado: 'PUBLICADO' }, { estado: 'PROGRAMADO', publicarEl: { lte: new Date() } }],
    },
    select: { id: true, sitioId: true, titulo: true, horaInicio: true, duracionMinutos: true, todoElDia: true },
  })

// --- Mi recorrido ---------------------------------------------------------

export const crear = (datos) => prisma.miRecorrido.create({ data: datos })

export const porCodigo = (codigo) => prisma.miRecorrido.findUnique({ where: { codigo } })

export const existeCodigo = async (codigo) =>
  (await prisma.miRecorrido.count({ where: { codigo } })) > 0

export const actualizar = (codigo, datos) =>
  prisma.miRecorrido.update({ where: { codigo }, data: datos })

/** Los planes caducados se barren: son de un día concreto y ya pasó. */
export const purgar = () =>
  prisma.miRecorrido.deleteMany({ where: { fechaExpiracion: { lt: new Date() } } })

export { SELECCION_CANDIDATO }
