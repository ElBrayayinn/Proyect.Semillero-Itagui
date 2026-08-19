/**
 * Acceso a datos de PQRS.
 *
 * Serie de radicado propia (`PQRS-AAAA-NNNN`), consecutivo propio y bandeja
 * propia: el diseno es explicito en que solicitudes y PQRS no se mezclan.
 */

import prisma from '../../shared/lib/prisma.js'
import { generarRadicado, SERIE_PQRS } from '../../shared/utils/radicados.js'

const SELECCION_BANDEJA = {
  id: true,
  radicado: true,
  tipo: true,
  subtipo: true,
  asunto: true,
  nombreCompleto: true,
  correo: true,
  estado: true,
  fechaRadicacion: true,
  fechaLimite: true,
  diasHabilesRestantes: true,
  fechaRespuesta: true,
  dependenciaTraslado: true,
  asignadoA: { select: { id: true, nombreCompleto: true } },
  sitioRelacionado: { select: { slug: true, nombre: true } },
  _count: { select: { adjuntos: true } },
}

const CON_TODO = {
  asignadoA: { select: { id: true, nombreCompleto: true, correo: true } },
  respondidoPor: { select: { id: true, nombreCompleto: true } },
  sitioRelacionado: { select: { id: true, slug: true, nombre: true } },
  adjuntos: {
    select: {
      media: { select: { id: true, url: true, urlMiniatura: true, nombreArchivo: true, mimeType: true, tamanoBytes: true } },
    },
  },
}

/** Radica una PQRS con sus adjuntos, en una sola transaccion. */
export function crear(datos, adjuntos = []) {
  return prisma.$transaction(async (tx) => {
    const radicado = await generarRadicado(tx, SERIE_PQRS)

    return tx.pqrs.create({
      data: {
        ...datos,
        radicado,
        adjuntos: { create: adjuntos.map((media) => ({ media: { create: media } })) },
      },
      include: CON_TODO,
    })
  })
}

export const porRadicado = (radicado) =>
  prisma.pqrs.findUnique({ where: { radicado }, include: CON_TODO })

export const porId = (id) => prisma.pqrs.findUnique({ where: { id }, include: CON_TODO })

export async function listar(filtros, { salto, limite }) {
  const donde = {}
  if (filtros.estado) donde.estado = filtros.estado
  if (filtros.tipo) donde.tipo = filtros.tipo
  if (filtros.asignadoAId) donde.asignadoAId = filtros.asignadoAId
  if (filtros.sinAsignar) donde.asignadoAId = null
  if (filtros.texto) {
    donde.OR = [
      { radicado: { contains: filtros.texto } },
      { asunto: { contains: filtros.texto } },
      { nombreCompleto: { contains: filtros.texto } },
    ]
  }
  if (filtros.hasta) {
    donde.fechaLimite = { lte: filtros.hasta }
    donde.estado = filtros.estado ?? { in: ['RECIBIDA', 'ASIGNADA'] }
  }
  if (filtros.desde || filtros.hastaRadicacion) {
    donde.fechaRadicacion = {}
    if (filtros.desde) donde.fechaRadicacion.gte = filtros.desde
    if (filtros.hastaRadicacion) donde.fechaRadicacion.lte = filtros.hastaRadicacion
  }

  const [filas, total] = await prisma.$transaction([
    prisma.pqrs.findMany({
      where: donde,
      select: SELECCION_BANDEJA,
      orderBy: [{ fechaLimite: 'asc' }, { fechaRadicacion: 'desc' }],
      skip: salto,
      take: limite,
    }),
    prisma.pqrs.count({ where: donde }),
  ])

  return { filas, total }
}

export const actualizar = (id, datos) =>
  prisma.pqrs.update({ where: { id }, data: datos, include: CON_TODO })

export const contarPorEstado = () =>
  prisma.pqrs.groupBy({ by: ['estado'], _count: { estado: true }, orderBy: { estado: 'asc' } })

export const contarPorTipo = (desde, hasta) =>
  prisma.pqrs.groupBy({
    by: ['tipo'],
    where: { fechaRadicacion: { gte: desde, lte: hasta } },
    _count: { tipo: true },
    orderBy: { tipo: 'asc' },
  })

/** Las que siguen abiertas, para el recalculo diario de plazos. */
export const abiertasConPlazo = () =>
  prisma.pqrs.findMany({
    where: { estado: { in: ['RECIBIDA', 'ASIGNADA'] }, fechaLimite: { not: null } },
    select: { id: true, fechaLimite: true, diasHabilesRestantes: true },
  })

export const guardarDiasRestantes = (id, dias) =>
  prisma.pqrs.update({ where: { id }, data: { diasHabilesRestantes: dias } })

/** Datos crudos del informe mensual: radicadas, respondidas y tiempos. */
export const respondidasEnRango = (desde, hasta) =>
  prisma.pqrs.findMany({
    where: { fechaRespuesta: { gte: desde, lte: hasta } },
    select: {
      tipo: true,
      subtipo: true,
      fechaRadicacion: true,
      fechaLimite: true,
      fechaRespuesta: true,
      estado: true,
    },
  })

export const radicadasEnRango = (desde, hasta) =>
  prisma.pqrs.findMany({
    where: { fechaRadicacion: { gte: desde, lte: hasta } },
    select: { tipo: true, subtipo: true, estado: true, fechaLimite: true, fechaRespuesta: true },
  })

/** Plantillas de respuesta que ofrece el editor al responder. */
export const plantillas = (tipo) =>
  prisma.plantillaRespuesta.findMany({
    where: { activa: true, OR: [{ tipoAplicable: null }, { tipoAplicable: tipo ?? undefined }] },
    select: { id: true, nombre: true, cuerpo: true, tipoAplicable: true },
    orderBy: { nombre: 'asc' },
  })

export { SELECCION_BANDEJA }
