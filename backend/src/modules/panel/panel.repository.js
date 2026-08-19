/** Consultas del resumen del panel. */

import prisma from '../../shared/lib/prisma.js'
import { inicioDeHoy, sumarDias } from '../../shared/utils/fechas.js'

/** Estados que siguen abiertos y por tanto cuentan para los plazos. */
const SOLICITUDES_ABIERTAS = ['NUEVA', 'EN_VERIFICACION', 'CORRECCION_SOLICITADA']
const PQRS_ABIERTAS = ['RECIBIDA', 'ASIGNADA']

/** Cifras de las tarjetas del resumen. */
export async function tarjetas() {
  const ahora = new Date()
  const hoy = inicioDeHoy(ahora)
  const finDeHoy = sumarDias(hoy, 1)
  const enUnaSemana = sumarDias(hoy, 7)

  const [
    sitiosPublicados,
    sitiosBorrador,
    eventosProximos,
    recorridosPublicados,
    solicitudesAbiertas,
    solicitudesPorVencer,
    solicitudesVencidas,
    pqrsAbiertas,
    pqrsPorVencer,
    pqrsVencidas,
    resenasPendientes,
    aportesPendientes,
    mediaSinAlt,
    visitasHoy,
  ] = await prisma.$transaction([
    prisma.sitio.count({ where: { estado: 'PUBLICADO' } }),
    prisma.sitio.count({ where: { estado: 'BORRADOR' } }),
    prisma.evento.count({ where: { estado: 'PUBLICADO', fecha: { gte: hoy } } }),
    prisma.recorrido.count({ where: { estado: 'PUBLICADO' } }),

    prisma.solicitudRegistro.count({ where: { estado: { in: SOLICITUDES_ABIERTAS } } }),
    prisma.solicitudRegistro.count({
      where: {
        estado: { in: SOLICITUDES_ABIERTAS },
        fechaLimite: { gte: ahora, lte: enUnaSemana },
      },
    }),
    prisma.solicitudRegistro.count({
      where: { estado: { in: SOLICITUDES_ABIERTAS }, fechaLimite: { lt: ahora } },
    }),

    prisma.pqrs.count({ where: { estado: { in: PQRS_ABIERTAS } } }),
    prisma.pqrs.count({
      where: { estado: { in: PQRS_ABIERTAS }, fechaLimite: { gte: ahora, lte: enUnaSemana } },
    }),
    prisma.pqrs.count({
      where: { estado: { in: PQRS_ABIERTAS }, fechaLimite: { lt: ahora } },
    }),

    prisma.resena.count({ where: { estado: 'PENDIENTE' } }),
    prisma.aporteFotografico.count({ where: { estado: 'PENDIENTE' } }),
    prisma.media.count({ where: { tipo: 'FOTOGRAFIA', textoAlternativo: null } }),
    prisma.solicitudRegistro.count({
      where: { fechaVisitaAgendada: { gte: hoy, lt: finDeHoy } },
    }),
  ])

  return {
    sitiosPublicados,
    sitiosBorrador,
    eventosProximos,
    recorridosPublicados,
    solicitudesAbiertas,
    solicitudesPorVencer,
    solicitudesVencidas,
    pqrsAbiertas,
    pqrsPorVencer,
    pqrsVencidas,
    resenasPendientes,
    aportesPendientes,
    mediaSinAlt,
    visitasHoy,
  }
}

/** Trámites con plazo encima, ordenados por urgencia. */
export async function porVencer(limite = 8) {
  const enUnaSemana = sumarDias(inicioDeHoy(), 7)

  const [solicitudes, pqrs] = await prisma.$transaction([
    prisma.solicitudRegistro.findMany({
      where: { estado: { in: SOLICITUDES_ABIERTAS }, fechaLimite: { lte: enUnaSemana } },
      select: {
        id: true,
        radicado: true,
        nombreSitio: true,
        estado: true,
        fechaLimite: true,
        asignadoA: { select: { id: true, nombreCompleto: true } },
      },
      orderBy: { fechaLimite: 'asc' },
      take: limite,
    }),
    prisma.pqrs.findMany({
      where: { estado: { in: PQRS_ABIERTAS }, fechaLimite: { lte: enUnaSemana } },
      select: {
        id: true,
        radicado: true,
        asunto: true,
        tipo: true,
        estado: true,
        fechaLimite: true,
        asignadoA: { select: { id: true, nombreCompleto: true } },
      },
      orderBy: { fechaLimite: 'asc' },
      take: limite,
    }),
  ])

  return { solicitudes, pqrs }
}

/** Visitas de campo agendadas para hoy. */
export function visitasDeHoy() {
  const hoy = inicioDeHoy()

  return prisma.solicitudRegistro.findMany({
    where: { fechaVisitaAgendada: { gte: hoy, lt: sumarDias(hoy, 1) } },
    select: {
      id: true,
      radicado: true,
      nombreSitio: true,
      direccion: true,
      fechaVisitaAgendada: true,
      asignadoA: { select: { id: true, nombreCompleto: true } },
    },
    orderBy: { fechaVisitaAgendada: 'asc' },
  })
}

/** Eventos programados que se publican solos en los próximos días. */
export function publicacionesProgramadas(limite = 5) {
  return prisma.evento.findMany({
    where: { estado: 'PROGRAMADO', publicarEl: { gte: new Date() } },
    select: { id: true, slug: true, titulo: true, fecha: true, publicarEl: true },
    orderBy: { publicarEl: 'asc' },
    take: limite,
  })
}

/** Fichas publicadas que llevan más tiempo sin tocarse. */
export function fichasDesactualizadas(limite = 5) {
  return prisma.sitio.findMany({
    where: { estado: 'PUBLICADO' },
    select: { id: true, slug: true, nombre: true, fechaActualizacion: true },
    orderBy: { fechaActualizacion: 'asc' },
    take: limite,
  })
}

/** Trabajo abierto por persona, para repartir la carga. */
export async function cargaPorPersona() {
  const [solicitudes, pqrs, usuarios] = await prisma.$transaction([
    prisma.solicitudRegistro.groupBy({
      by: ['asignadoAId'],
      where: { estado: { in: SOLICITUDES_ABIERTAS }, asignadoAId: { not: null } },
      _count: { asignadoAId: true },
      orderBy: { asignadoAId: 'asc' },
    }),
    prisma.pqrs.groupBy({
      by: ['asignadoAId'],
      where: { estado: { in: PQRS_ABIERTAS }, asignadoAId: { not: null } },
      _count: { asignadoAId: true },
      orderBy: { asignadoAId: 'asc' },
    }),
    prisma.usuario.findMany({
      where: { activo: true },
      select: { id: true, nombreCompleto: true, rol: true },
      orderBy: { nombreCompleto: 'asc' },
    }),
  ])

  return { solicitudes, pqrs, usuarios }
}

export { SOLICITUDES_ABIERTAS, PQRS_ABIERTAS }
