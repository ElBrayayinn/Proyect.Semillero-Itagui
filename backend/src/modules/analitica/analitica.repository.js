/** Acceso a datos de analitica. Solo agregados: ni IP ni identificadores personales. */

import prisma from '../../shared/lib/prisma.js'

export const crear = (datos) => prisma.eventoAnalitica.create({ data: datos })

export const contarPorTipo = (tipo, desde) =>
  prisma.eventoAnalitica.count({ where: { tipo, fecha: { gte: desde } } })

/**
 * Terminos mas buscados en una ventana de tiempo.
 *
 * @param {'BUSQUEDA'|'BUSQUEDA_SIN_RESULTADO'} tipo
 * @param {Date} desde
 * @param {number} limite
 */
export const terminosMasBuscados = (tipo, desde, limite = 8) =>
  prisma.eventoAnalitica.groupBy({
    by: ['termino'],
    where: { tipo, fecha: { gte: desde }, termino: { not: null } },
    /// Se cuenta la propia columna agrupada para poder ordenar por ese conteo.
    _count: { termino: true },
    orderBy: { _count: { termino: 'desc' } },
    take: limite,
  })

/** Vistas por entidad, para «lo más visitado» de las estadísticas. */
export const masVistos = (tipo, desde, limite = 8) =>
  prisma.eventoAnalitica.groupBy({
    by: ['entidadId'],
    where: { tipo, fecha: { gte: desde }, entidadId: { not: null } },
    _count: { entidadId: true },
    orderBy: { _count: { entidadId: 'desc' } },
    take: limite,
  })
