/**
 * Solicitudes de registro en el inventario.
 *
 * Un comercio pide entrar al inventario turistico, la Secretaria verifica en
 * campo y, si aprueba, nace una ficha en BORRADOR para que un editor la
 * complete. Reglas que este service hace cumplir:
 *
 *  · El radicado lo asigna el servidor, nunca el formulario.
 *  · El plazo son cinco dias habiles colombianos contados desde la radicacion.
 *  · Aprobar **jamas** publica: crea el sitio en BORRADOR y avisa. Publicar es
 *    potestad de otro rol y de otro momento.
 *  · Rechazar exige motivo, porque ese texto viaja al correo del solicitante.
 */

import { ErrorNoEncontrado, ErrorReglaDeNegocio } from '../../shared/errors/index.js'
import { paginacionDe, listado } from '../../shared/utils/respuestas.js'
import { formatoLargo } from '../../shared/utils/fechas.js'
import { calcularFechaLimite, estadoVencimiento, PLAZO_SOLICITUD } from '../../shared/utils/dias-habiles.js'
import { exigir } from '../../shared/lib/permisos.js'
import { registrarDesde } from '../../shared/lib/auditoria.js'
import { procesarAdjuntos } from '../../shared/lib/adjuntos.js'
import { enviarPlantilla } from '../../shared/lib/correo.js'
import { slugUnico } from '../../shared/lib/slug.js'
import { recortar } from '../../shared/lib/seo.js'
import prisma from '../../shared/lib/prisma.js'
import {
  solicitudRadicada,
  solicitudAprobada,
  solicitudRechazada,
  solicitudCorreccion,
} from '../../shared/lib/plantillas-correo.js'
import { bandera } from '../configuracion/configuracion.service.js'
import { exigirPorSlugOId } from '../categorias/categorias.service.js'
import * as repositorio from './solicitudes.repository.js'
import { CAMPOS_VERIFICACION } from './solicitudes.validators.js'

/** Fotografias que exige el formulario. */
export const MINIMO_FOTOS = 3
export const MAXIMO_FOTOS = 10

/** Estados en los que la solicitud sigue viva. */
const ABIERTOS = ['NUEVA', 'EN_VERIFICACION', 'CORRECCION_SOLICITADA']

/** Etiqueta legible de cada estado, tal como la pinta el panel. */
export const ETIQUETAS = {
  BORRADOR: 'Borrador',
  NUEVA: 'Nueva',
  EN_VERIFICACION: 'En verificación',
  APROBADA: 'Aprobada',
  RECHAZADA: 'Rechazada',
  CORRECCION_SOLICITADA: 'Corrección solicitada',
}

// --- Formulario publico ---------------------------------------------------

/**
 * Radica una solicitud.
 *
 * @param {object} datos Campos validados.
 * @param {{fotos:Array, camaraComercio:Array, autorizacion:Array}} archivos
 */
export async function radicar(datos, archivos = {}) {
  if (!(await bandera('registroPublicoHabilitado', true))) {
    throw new ErrorReglaDeNegocio(
      'El registro de nuevos sitios está cerrado por ahora. Escríbenos a turismo@itagui.gov.co',
      null,
      'REGISTRO_CERRADO',
    )
  }

  const fotos = archivos.fotos ?? []
  if (fotos.length < MINIMO_FOTOS) {
    const faltan = MINIMO_FOTOS - fotos.length
    throw new ErrorReglaDeNegocio(`Adjunta al menos ${MINIMO_FOTOS} fotografías del sitio`, {
      fotos: faltan === 1 ? 'Falta 1 fotografía' : `Faltan ${faltan} fotografías`,
    })
  }
  if (fotos.length > MAXIMO_FOTOS) {
    throw new ErrorReglaDeNegocio(`Puedes adjuntar hasta ${MAXIMO_FOTOS} fotografías`, {
      fotos: `Máximo ${MAXIMO_FOTOS}`,
    })
  }

  const categoria = await exigirPorSlugOId(datos.categoriaId)

  // El RNT es obligatorio por ley para prestadores de alojamiento; para una
  // panaderia no tiene ningun sentido pedirlo.
  if (categoria.slug === 'alojamiento' && !datos.rnt) {
    throw new ErrorReglaDeNegocio('Los alojamientos deben registrar su RNT', {
      rnt: 'Escribe el número del Registro Nacional de Turismo',
    })
  }

  const [mediaFotos, mediaCamara, mediaAutorizacion] = await Promise.all([
    procesarAdjuntos(fotos, { carpeta: 'solicitudes' }),
    procesarAdjuntos(archivos.camaraComercio ?? [], { carpeta: 'solicitudes/documentos' }),
    procesarAdjuntos(archivos.autorizacion ?? [], { carpeta: 'solicitudes/documentos' }),
  ])

  const fechaRadicacion = new Date()
  const fechaLimite = calcularFechaLimite(fechaRadicacion, PLAZO_SOLICITUD)

  const solicitud = await repositorio.crear(
    {
      nombreSitio: datos.nombreSitio,
      categoriaId: categoria.id,
      entradilla: datos.entradilla,
      direccion: datos.direccion,
      comuna: datos.comuna ?? null,
      telefono: datos.telefono,
      correo: datos.correo,
      horarioTexto: datos.horarioTexto ?? null,
      sitioWebORed: datos.sitioWebORed ?? null,
      solicitanteNombre: datos.solicitanteNombre,
      solicitanteRol: datos.solicitanteRol ?? null,
      solicitanteDocumento: datos.solicitanteDocumento ?? null,
      rnt: datos.rnt ?? null,
      estado: 'NUEVA',
      aceptaTratamientoDatos: true,
      fechaTratamientoDatos: fechaRadicacion,
      fechaRadicacion,
      fechaLimite,
    },
    {
      fotos: mediaFotos,
      camaraComercio: mediaCamara[0] ?? null,
      autorizacion: mediaAutorizacion[0] ?? null,
    },
  )

  await enviarPlantilla(
    solicitud.correo,
    solicitudRadicada({
      nombre: solicitud.solicitanteNombre.split(' ')[0],
      radicado: solicitud.radicado,
      nombreSitio: solicitud.nombreSitio,
      fechaLimite: solicitud.fechaLimite,
    }),
  )

  return {
    radicado: solicitud.radicado,
    estado: solicitud.estado,
    fechaRadicacion: solicitud.fechaRadicacion,
    fechaLimite: solicitud.fechaLimite,
    fechaLimiteTexto: formatoLargo(solicitud.fechaLimite),
    mensaje: `Radicamos tu solicitud con el número ${solicitud.radicado}. Te escribimos a ${solicitud.correo} con la confirmación`,
  }
}

/**
 * Consulta publica por radicado.
 *
 * Devuelve el estado y las fechas, nunca los datos personales del solicitante
 * ni sus documentos: los radicados son consecutivos y adivinables, asi que
 * esta puerta solo puede contar lo que el propio solicitante ya sabe.
 */
/**
 * Estado de una solicitud para quien la radicó.
 *
 * Radicado y correo, y la misma respuesta cuando cualquiera de los dos falla:
 * distinguir «no existe» de «no es tu correo» permitiría averiguar qué
 * radicados están en uso probándolos en orden.
 */
export async function estadoPublico(radicado, correo) {
  const solicitud = await repositorio.porRadicado(radicado)

  const noEncontrada = new ErrorNoEncontrado(
    'No encontramos ninguna solicitud con ese radicado y ese correo',
  )
  if (!solicitud) throw noEncontrada
  if (String(solicitud.correo ?? '').toLowerCase() !== String(correo ?? '').toLowerCase()) {
    throw noEncontrada
  }

  const vencimiento = estadoVencimiento(solicitud.fechaLimite)

  return {
    radicado: solicitud.radicado,
    estado: solicitud.estado,
    estadoTexto: ETIQUETAS[solicitud.estado],
    nombreSitio: solicitud.nombreSitio,
    categoria: solicitud.categoria.nombre,
    fechaRadicacion: solicitud.fechaRadicacion,
    fechaRadicacionTexto: formatoLargo(solicitud.fechaRadicacion),
    fechaLimite: solicitud.fechaLimite,
    fechaLimiteTexto: solicitud.fechaLimite ? formatoLargo(solicitud.fechaLimite) : null,
    plazo: ABIERTOS.includes(solicitud.estado) ? vencimiento : null,
    fechaVisitaAgendada: solicitud.fechaVisitaAgendada,
    /// Solo se cuenta el motivo cuando la solicitud ya se resolvio.
    motivoRechazo: solicitud.estado === 'RECHAZADA' ? solicitud.motivoRechazo : null,
    observacion: solicitud.estado === 'CORRECCION_SOLICITADA' ? solicitud.notaVerificacion : null,
    linea: lineaDeTiempo(solicitud),
  }
}

/** Pasos del trámite, para pintar la línea de tiempo de la consulta pública. */
function lineaDeTiempo(solicitud) {
  const pasos = [
    { paso: 'Radicada', fecha: solicitud.fechaRadicacion, cumplido: true },
    {
      paso: 'En verificación',
      fecha: solicitud.estado === 'NUEVA' ? null : solicitud.fechaActualizacion,
      cumplido: solicitud.estado !== 'NUEVA',
    },
  ]

  if (solicitud.fechaVisitaAgendada) {
    pasos.push({
      paso: 'Visita agendada',
      fecha: solicitud.fechaVisitaAgendada,
      cumplido: solicitud.fechaVisitaAgendada <= new Date(),
    })
  }

  pasos.push({
    paso: solicitud.estado === 'RECHAZADA' ? 'Rechazada' : 'Aprobada',
    fecha: solicitud.fechaResolucion,
    cumplido: Boolean(solicitud.fechaResolucion),
  })

  return pasos
}

// --- Bandeja del panel ----------------------------------------------------

/** Fila de la bandeja, con su plazo ya calculado. */
function aFila(solicitud) {
  return {
    id: solicitud.id,
    radicado: solicitud.radicado,
    nombreSitio: solicitud.nombreSitio,
    categoria: solicitud.categoria,
    comuna: solicitud.comuna,
    direccion: solicitud.direccion,
    solicitante: solicitud.solicitanteNombre,
    correo: solicitud.correo,
    telefono: solicitud.telefono,
    estado: solicitud.estado,
    estadoTexto: ETIQUETAS[solicitud.estado],
    fechaRadicacion: solicitud.fechaRadicacion,
    fechaLimite: solicitud.fechaLimite,
    fechaVisitaAgendada: solicitud.fechaVisitaAgendada,
    asignadoA: solicitud.asignadoA,
    totalFotos: solicitud._count?.fotos ?? 0,
    plazo: ABIERTOS.includes(solicitud.estado) ? estadoVencimiento(solicitud.fechaLimite) : null,
  }
}

export async function listar(usuario, consulta) {
  exigir(usuario, 'solicitudes.ver')
  const paginacion = paginacionDe(consulta)

  const { filas, total } = await repositorio.listar(
    {
      estado: consulta.estado,
      categoriaId: consulta.categoriaId,
      asignadoAId: consulta.asignadoA,
      sinAsignar: consulta.sinAsignar,
      texto: consulta.q,
      hasta: consulta.porVencer ? new Date() : undefined,
    },
    paginacion,
  )

  const respuesta = listado(filas.map(aFila), paginacion, total)
  respuesta.conteos = await conteos()
  return respuesta
}

/** Cuántas hay en cada estado, para las pestañas de la bandeja. */
async function conteos() {
  const filas = await repositorio.contarPorEstado()
  const porEstado = Object.fromEntries(filas.map((f) => [f.estado, f._count.estado]))
  return {
    ...porEstado,
    abiertas: ABIERTOS.reduce((suma, estado) => suma + (porEstado[estado] ?? 0), 0),
  }
}

/** Detalle completo, con documentos y lista de verificación. */
export async function detalle(usuario, id) {
  exigir(usuario, 'solicitudes.ver')
  const solicitud = await exigirSolicitud(id)

  return {
    ...aFila(solicitud),
    entradilla: solicitud.entradilla,
    horarioTexto: solicitud.horarioTexto,
    sitioWebORed: solicitud.sitioWebORed,
    solicitanteRol: solicitud.solicitanteRol,
    solicitanteDocumento: solicitud.solicitanteDocumento,
    rnt: solicitud.rnt,
    aceptaTratamientoDatos: solicitud.aceptaTratamientoDatos,
    fechaTratamientoDatos: solicitud.fechaTratamientoDatos,
    listaVerificacion: completarLista(solicitud.listaVerificacion),
    notaVerificacion: solicitud.notaVerificacion,
    motivoRechazo: solicitud.motivoRechazo,
    fechaResolucion: solicitud.fechaResolucion,
    fotos: solicitud.fotos.map((f) => ({
      id: f.media.id,
      url: f.media.url,
      miniatura: f.media.urlMiniatura ?? f.media.url,
      nombreArchivo: f.media.nombreArchivo,
      orden: f.orden,
    })),
    documentos: {
      camaraComercio: solicitud.camaraComercioMedia,
      autorizacionImagenes: solicitud.autorizacionImagenesMedia,
    },
    sitioCreado: solicitud.sitioCreado,
  }
}

/** La lista de verificación siempre viaja completa, con los cinco ítems. */
const completarLista = (lista = {}) =>
  Object.fromEntries(CAMPOS_VERIFICACION.map((campo) => [campo, Boolean(lista?.[campo])]))

async function exigirSolicitud(id) {
  const solicitud = await repositorio.porId(id)
  if (!solicitud) throw new ErrorNoEncontrado('No encontramos esa solicitud')
  return solicitud
}

/** Una solicitud ya resuelta no se toca. */
function exigirAbierta(solicitud) {
  if (!ABIERTOS.includes(solicitud.estado)) {
    throw new ErrorReglaDeNegocio(
      `La solicitud ${solicitud.radicado} ya está ${ETIQUETAS[solicitud.estado].toLowerCase()} y no admite cambios`,
      null,
      'SOLICITUD_RESUELTA',
    )
  }
}

export async function asignar(usuario, id, usuarioId, req) {
  exigir(usuario, 'solicitudes.verificar')
  const solicitud = await exigirSolicitud(id)
  exigirAbierta(solicitud)

  const actualizada = await repositorio.actualizar(id, {
    asignadoAId: usuarioId,
    estado: solicitud.estado === 'NUEVA' ? 'EN_VERIFICACION' : solicitud.estado,
  })

  await registrarDesde(req, {
    accion: 'asignar',
    entidad: 'solicitud',
    entidadId: solicitud.radicado,
    cambios: { antes: { asignadoAId: solicitud.asignadoAId }, despues: { asignadoAId: usuarioId } },
  })

  return aFila(actualizada)
}

export async function asignarLote(usuario, ids, usuarioId, req) {
  exigir(usuario, 'solicitudes.verificar')
  const resultado = await repositorio.asignarLote(ids, usuarioId)

  await registrarDesde(req, {
    accion: 'asignar-lote',
    entidad: 'solicitud',
    cambios: { despues: { ids, asignadoAId: usuarioId } },
  })

  return { asignadas: resultado.count, usuarioId }
}

/** Guarda la lista de verificación en campo y la nota del verificador. */
export async function guardarVerificacion(usuario, id, datos, req) {
  exigir(usuario, 'solicitudes.verificar')
  const solicitud = await exigirSolicitud(id)
  exigirAbierta(solicitud)

  const lista = { ...completarLista(solicitud.listaVerificacion), ...datos.listaVerificacion }

  const actualizada = await repositorio.actualizar(id, {
    listaVerificacion: lista,
    notaVerificacion: datos.notaVerificacion ?? solicitud.notaVerificacion,
    estado: solicitud.estado === 'NUEVA' ? 'EN_VERIFICACION' : solicitud.estado,
  })

  await registrarDesde(req, {
    accion: 'verificar',
    entidad: 'solicitud',
    entidadId: solicitud.radicado,
    cambios: { antes: { listaVerificacion: solicitud.listaVerificacion }, despues: { listaVerificacion: lista } },
  })

  return {
    ...aFila(actualizada),
    listaVerificacion: lista,
    notaVerificacion: actualizada.notaVerificacion,
    completa: Object.values(lista).every(Boolean),
  }
}

export async function agendarVisita(usuario, id, datos, req) {
  exigir(usuario, 'solicitudes.verificar')
  const solicitud = await exigirSolicitud(id)
  exigirAbierta(solicitud)

  const actualizada = await repositorio.actualizar(id, {
    fechaVisitaAgendada: datos.fecha,
    estado: 'EN_VERIFICACION',
    notaVerificacion: datos.nota ?? solicitud.notaVerificacion,
  })

  await registrarDesde(req, {
    accion: 'agendar-visita',
    entidad: 'solicitud',
    entidadId: solicitud.radicado,
    cambios: { despues: { fechaVisitaAgendada: datos.fecha } },
  })

  return aFila(actualizada)
}

/**
 * Aprueba la solicitud y crea la ficha.
 *
 * La ficha nace en BORRADOR con lo declarado y con las fotografias aportadas.
 * La entradilla del formulario admite 600 caracteres y la de la ficha 180, asi
 * que se recorta para la entradilla y el texto completo pasa a la descripcion:
 * lo que escribio el comerciante no se pierde, solo cambia de sitio.
 */
export async function aprobar(usuario, id, req) {
  exigir(usuario, 'solicitudes.aprobar')
  const solicitud = await exigirSolicitud(id)
  exigirAbierta(solicitud)

  const fotos = solicitud.fotos.map((f) => f.media.id)
  const slug = await slugUnico(prisma.sitio, solicitud.nombreSitio)

  const datosSitio = {
    slug,
    nombre: solicitud.nombreSitio,
    entradilla: recortar(solicitud.entradilla, 180),
    // Texto plano, no HTML: la ficha publica pinta la descripcion partiendola
    // en parrafos por los saltos de linea y escapando el contenido, asi que un
    // `<p>` acababa viendose literalmente en el portal. Ademas este texto lo
    // escribio un ciudadano: guardarlo como marcado seria admitir etiquetas de
    // origen externo en el contenido publicado.
    descripcionLarga: solicitud.entradilla,
    categoriaId: solicitud.categoriaId,
    comuna: solicitud.comuna,
    direccion: solicitud.direccion,
    telefono: solicitud.telefono,
    correo: solicitud.correo,
    sitioWeb: solicitud.sitioWebORed,
    atributos: solicitud.rnt ? { rnt: solicitud.rnt } : undefined,
    autorId: usuario.id,
    imagenPortadaId: fotos[0] ?? null,
    galeria: { create: fotos.map((mediaId, orden) => ({ mediaId, orden })) },
  }

  const actualizada = await repositorio.aprobar(solicitud, datosSitio)

  await enviarPlantilla(
    solicitud.correo,
    solicitudAprobada({
      nombre: solicitud.solicitanteNombre.split(' ')[0],
      radicado: solicitud.radicado,
      nombreSitio: solicitud.nombreSitio,
    }),
  )

  await registrarDesde(req, {
    accion: 'aprobar',
    entidad: 'solicitud',
    entidadId: solicitud.radicado,
    cambios: { antes: { estado: solicitud.estado }, despues: { estado: 'APROBADA', sitioCreadoId: actualizada.sitioCreadoId } },
  })

  return {
    ...aFila(actualizada),
    sitioCreado: actualizada.sitioCreado,
    mensaje: `Aprobada. Creamos la ficha «${solicitud.nombreSitio}» en borrador para completarla`,
  }
}

export async function rechazar(usuario, id, { motivo }, req) {
  exigir(usuario, 'solicitudes.aprobar')
  const solicitud = await exigirSolicitud(id)
  exigirAbierta(solicitud)

  const actualizada = await repositorio.actualizar(id, {
    estado: 'RECHAZADA',
    motivoRechazo: motivo,
    fechaResolucion: new Date(),
  })

  await enviarPlantilla(
    solicitud.correo,
    solicitudRechazada({
      nombre: solicitud.solicitanteNombre.split(' ')[0],
      radicado: solicitud.radicado,
      nombreSitio: solicitud.nombreSitio,
      motivo,
    }),
  )

  await registrarDesde(req, {
    accion: 'rechazar',
    entidad: 'solicitud',
    entidadId: solicitud.radicado,
    cambios: { antes: { estado: solicitud.estado }, despues: { estado: 'RECHAZADA', motivoRechazo: motivo } },
  })

  return { ...aFila(actualizada), motivoRechazo: motivo }
}

/**
 * Pide una correccion al solicitante.
 *
 * El plazo no se reinicia: la Secretaria sigue teniendo los mismos cinco dias
 * habiles para resolver, y reiniciarlo cada vez que se pide un dato convertiria
 * el plazo de ley en una cuenta infinita.
 */
export async function pedirCorreccion(usuario, id, { observacion }, req) {
  exigir(usuario, 'solicitudes.verificar')
  const solicitud = await exigirSolicitud(id)
  exigirAbierta(solicitud)

  const actualizada = await repositorio.actualizar(id, {
    estado: 'CORRECCION_SOLICITADA',
    notaVerificacion: observacion,
  })

  await enviarPlantilla(
    solicitud.correo,
    solicitudCorreccion({
      nombre: solicitud.solicitanteNombre.split(' ')[0],
      radicado: solicitud.radicado,
      nombreSitio: solicitud.nombreSitio,
      observacion,
    }),
  )

  await registrarDesde(req, {
    accion: 'pedir-correccion',
    entidad: 'solicitud',
    entidadId: solicitud.radicado,
    cambios: { antes: { estado: solicitud.estado }, despues: { estado: 'CORRECCION_SOLICITADA' } },
  })

  return { ...aFila(actualizada), observacion }
}

/** Resumen para las tarjetas del panel. */
export async function resumen(usuario) {
  exigir(usuario, 'solicitudes.ver')
  return conteos()
}
