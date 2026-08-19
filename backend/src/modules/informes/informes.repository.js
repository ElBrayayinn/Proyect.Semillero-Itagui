/** Consultas de los informes. Solo lectura, y siempre acotadas por fecha. */

import prisma from '../../shared/lib/prisma.js'

export const inventario = () =>
  prisma.sitio.findMany({
    select: {
      id: true,
      slug: true,
      nombre: true,
      estado: true,
      comuna: true,
      direccion: true,
      telefono: true,
      correo: true,
      sitioWeb: true,
      entradaLibre: true,
      destacado: true,
      latitud: true,
      longitud: true,
      duracionSugerida: true,
      calificacionPromedio: true,
      totalResenas: true,
      totalVisitas: true,
      version: true,
      fechaActualizacion: true,
      horarios: true,
      tarifas: true,
      servicios: true,
      atributos: true,
      seoTitulo: true,
      seoDescripcion: true,
      descripcionLarga: true,
      entradilla: true,
      imagenPortadaId: true,
      imagenPortada: { select: { textoAlternativo: true } },
      categoria: { select: { nombre: true, slug: true } },
      autor: { select: { nombreCompleto: true } },
      galeria: { select: { media: { select: { textoAlternativo: true } } } },
      traducciones: { select: { idioma: true } },
      _count: { select: { galeria: true } },
    },
    orderBy: [{ estado: 'asc' }, { nombre: 'asc' }],
  })

export const eventos = (desde, hasta) =>
  prisma.evento.findMany({
    where: { fecha: { gte: desde, lte: hasta } },
    select: {
      id: true,
      slug: true,
      titulo: true,
      fecha: true,
      horaInicio: true,
      duracionMinutos: true,
      categoriaEvento: true,
      estado: true,
      entradaLibre: true,
      costo: true,
      aforo: true,
      organizador: true,
      lugarTexto: true,
      cierreDeVias: true,
      sitio: { select: { nombre: true, comuna: true } },
    },
    orderBy: { fecha: 'asc' },
  })

export const solicitudes = (desde, hasta) =>
  prisma.solicitudRegistro.findMany({
    where: { fechaRadicacion: { gte: desde, lte: hasta } },
    select: {
      radicado: true,
      nombreSitio: true,
      solicitanteNombre: true,
      correo: true,
      telefono: true,
      estado: true,
      fechaRadicacion: true,
      fechaLimite: true,
      fechaResolucion: true,
      fechaVisitaAgendada: true,
      categoria: { select: { nombre: true } },
      asignadoA: { select: { nombreCompleto: true } },
      sitioCreadoId: true,
    },
    orderBy: { fechaRadicacion: 'asc' },
  })

export const pqrs = (desde, hasta) =>
  prisma.pqrs.findMany({
    where: { fechaRadicacion: { gte: desde, lte: hasta } },
    select: {
      radicado: true,
      tipo: true,
      subtipo: true,
      asunto: true,
      estado: true,
      fechaRadicacion: true,
      fechaLimite: true,
      fechaRespuesta: true,
      dependenciaTraslado: true,
      asignadoA: { select: { nombreCompleto: true } },
      respondidoPor: { select: { nombreCompleto: true } },
    },
    orderBy: { fechaRadicacion: 'asc' },
  })

export const resenas = (desde, hasta) =>
  prisma.resena.findMany({
    where: { fechaCreacion: { gte: desde, lte: hasta } },
    select: {
      calificacion: true,
      comentario: true,
      nombreVisitante: true,
      estado: true,
      fechaCreacion: true,
      sitio: { select: { nombre: true, slug: true } },
      moderadaPor: { select: { nombreCompleto: true } },
    },
    orderBy: { fechaCreacion: 'asc' },
  })
