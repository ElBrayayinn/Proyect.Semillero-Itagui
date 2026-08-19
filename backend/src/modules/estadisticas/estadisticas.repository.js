/**
 * Consultas agregadas de analitica.
 *
 * Todo sale agregado: ni una fila individual, ni una IP, ni nada que apunte a
 * una persona. Lo unico que identifica una sesion es el `sesionId` anonimo que
 * genera el propio navegador, y aqui solo se usa para contarlas.
 *
 * Las series por dia y por mes van en SQL crudo porque Prisma no sabe agrupar
 * por fecha truncada, y traerse cien mil filas para contarlas en memoria no es
 * una opcion.
 */

import { Prisma } from '@prisma/client'

import prisma from '../../shared/lib/prisma.js'

/**
 * Desfase de Colombia como texto fijo.
 *
 * Se usa `-05:00` y no el nombre de la zona porque `CONVERT_TZ` con nombres
 * exige que MySQL tenga cargadas las tablas de zonas horarias, algo que no se
 * puede dar por hecho en el servidor del municipio. Colombia no cambia de hora,
 * asi que el desfase fijo es exacto, no una aproximacion.
 */
const DESFASE = '-05:00'

/** Un día del calendario en Bogotá, a partir del instante guardado en UTC. */
const DIA_LOCAL = Prisma.sql`DATE(CONVERT_TZ(fecha, '+00:00', ${DESFASE}))`
const MES_LOCAL = Prisma.sql`DATE_FORMAT(CONVERT_TZ(fecha, '+00:00', ${DESFASE}), '%Y-%m')`

/** Conteos por tipo de evento en una ventana. */
export const conteoPorTipo = (desde, hasta) =>
  prisma.eventoAnalitica.groupBy({
    by: ['tipo'],
    where: { fecha: { gte: desde, lt: hasta } },
    _count: { tipo: true },
    orderBy: { tipo: 'asc' },
  })

/** Sesiones distintas: es la medida de «cuánta gente», no de cuántos clics. */
export async function sesiones(desde, hasta) {
  const [fila] = await prisma.$queryRaw`
    SELECT COUNT(DISTINCT sesionId) AS total
    FROM eventos_analitica
    WHERE fecha >= ${desde} AND fecha < ${hasta} AND sesionId IS NOT NULL`
  return Number(fila?.total ?? 0)
}

/** Serie diaria de un tipo de evento, en días de Bogotá. */
export const serieDiaria = (tipo, desde, hasta) => prisma.$queryRaw`
  SELECT ${DIA_LOCAL} AS periodo, COUNT(*) AS total
  FROM eventos_analitica
  WHERE tipo = ${tipo} AND fecha >= ${desde} AND fecha < ${hasta}
  GROUP BY periodo
  ORDER BY periodo ASC`

/** Serie mensual, para la vista de doce meses. */
export const serieMensual = (tipo, desde, hasta) => prisma.$queryRaw`
  SELECT ${MES_LOCAL} AS periodo, COUNT(*) AS total
  FROM eventos_analitica
  WHERE tipo = ${tipo} AND fecha >= ${desde} AND fecha < ${hasta}
  GROUP BY periodo
  ORDER BY periodo ASC`

/** Reparto por dispositivo. */
export const porDispositivo = (desde, hasta) =>
  prisma.eventoAnalitica.groupBy({
    by: ['dispositivo'],
    where: { fecha: { gte: desde, lt: hasta }, dispositivo: { not: null } },
    _count: { dispositivo: true },
    orderBy: { _count: { dispositivo: 'desc' } },
  })

/** De dónde llega la gente, según lo que declara el frontend. */
export const porProcedencia = (desde, hasta, limite = 8) =>
  prisma.eventoAnalitica.groupBy({
    by: ['procedencia'],
    where: { fecha: { gte: desde, lt: hasta }, procedencia: { not: null } },
    _count: { procedencia: true },
    orderBy: { _count: { procedencia: 'desc' } },
    take: limite,
  })

/** Lo más visto de un tipo, con su tiempo medio de lectura. */
export const masVistos = (tipo, desde, hasta, limite = 8) =>
  prisma.eventoAnalitica.groupBy({
    by: ['entidadId'],
    where: { tipo, fecha: { gte: desde, lt: hasta }, entidadId: { not: null } },
    _count: { entidadId: true },
    _avg: { duracionSegundos: true },
    orderBy: { _count: { entidadId: 'desc' } },
    take: limite,
  })

/** Términos buscados, con o sin resultado. */
export const terminos = (tipo, desde, hasta, limite = 20) =>
  prisma.eventoAnalitica.groupBy({
    by: ['termino'],
    where: { tipo, fecha: { gte: desde, lt: hasta }, termino: { not: null } },
    _count: { termino: true },
    orderBy: { _count: { termino: 'desc' } },
    take: limite,
  })

/** Última vez que se buscó cada término: dice si el hueco sigue abierto. */
export const ultimaBusqueda = (tipo, desde, hasta) => prisma.$queryRaw`
  SELECT termino, MAX(fecha) AS ultima
  FROM eventos_analitica
  WHERE tipo = ${tipo} AND fecha >= ${desde} AND fecha < ${hasta} AND termino IS NOT NULL
  GROUP BY termino`

/** Nombres de las entidades que aparecen en los rankings. */
export const nombresDeSitios = (ids) =>
  prisma.sitio.findMany({
    where: { id: { in: ids } },
    select: { id: true, slug: true, nombre: true, comuna: true, categoria: { select: { nombre: true, slug: true } } },
  })

export const nombresDeEventos = (ids) =>
  prisma.evento.findMany({ where: { id: { in: ids } }, select: { id: true, slug: true, titulo: true, fecha: true } })

export const nombresDeRecorridos = (ids) =>
  prisma.recorrido.findMany({ where: { id: { in: ids } }, select: { id: true, slug: true, nombre: true, tipo: true } })

// --- Cifras del inventario y de los tramites ------------------------------

/** Fotografía del inventario en este momento. */
export async function inventario() {
  const [sitios, eventos, recorridos, resenas, media] = await prisma.$transaction([
    prisma.sitio.groupBy({ by: ['estado'], _count: { estado: true }, orderBy: { estado: 'asc' } }),
    prisma.evento.groupBy({ by: ['estado'], _count: { estado: true }, orderBy: { estado: 'asc' } }),
    prisma.recorrido.groupBy({ by: ['estado'], _count: { estado: true }, orderBy: { estado: 'asc' } }),
    prisma.resena.groupBy({ by: ['estado'], _count: { estado: true }, orderBy: { estado: 'asc' } }),
    prisma.media.count(),
  ])

  return { sitios, eventos, recorridos, resenas, media }
}

/** Trámites radicados en la ventana, para el informe de gestión. */
export async function tramites(desde, hasta) {
  const [solicitudes, pqrs] = await prisma.$transaction([
    prisma.solicitudRegistro.groupBy({
      by: ['estado'],
      where: { fechaRadicacion: { gte: desde, lt: hasta } },
      _count: { estado: true },
      orderBy: { estado: 'asc' },
    }),
    prisma.pqrs.groupBy({
      by: ['estado'],
      where: { fechaRadicacion: { gte: desde, lt: hasta } },
      _count: { estado: true },
      orderBy: { estado: 'asc' },
    }),
  ])

  return { solicitudes, pqrs }
}

/** Sitios más visitados según el contador acumulado de la ficha. */
export const sitiosMasVisitados = (limite = 10) =>
  prisma.sitio.findMany({
    where: { estado: 'PUBLICADO' },
    select: { id: true, slug: true, nombre: true, totalVisitas: true, calificacionPromedio: true, totalResenas: true },
    orderBy: { totalVisitas: 'desc' },
    take: limite,
  })

export { DESFASE }
