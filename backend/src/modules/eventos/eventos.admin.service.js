/**
 * Editor de la agenda.
 *
 * Reglas del diseno que este service hace cumplir:
 *
 *  · **No se publica un evento incompleto.** La lista de verificacion previa
 *    tiene comprobaciones bloqueantes —fecha, hora, lugar, portada— y otras que
 *    solo se recomiendan. Publicar con algo bloqueante pendiente se rechaza
 *    diciendo exactamente que falta.
 *  · **PROGRAMADO es un estado real.** Un evento programado sale al portal solo
 *    cuando llega `publicarEl`; hasta entonces no se ve. Eso lo resuelve la
 *    consulta publica, no un job.
 *  · **Cierre de vias avisa a Movilidad.** Si el evento cierra vias, al
 *    publicarlo sale el correo y queda anotado con su fecha, para que exista
 *    constancia de que se aviso.
 */

import { ErrorNoEncontrado, ErrorReglaDeNegocio } from '../../shared/errors/index.js'
import { paginacionDe, listado, aNumero } from '../../shared/utils/respuestas.js'
import { exigir } from '../../shared/lib/permisos.js'
import { registrarDesde, calcularCambios } from '../../shared/lib/auditoria.js'
import { slugUnico, aSlug } from '../../shared/lib/slug.js'
import { enviarPlantilla } from '../../shared/lib/correo.js'
import * as plantillas from '../../shared/lib/plantillas-correo.js'
import logger from '../../shared/lib/logger.js'
import config from '../../config/index.js'
import prisma from '../../shared/lib/prisma.js'
import { invalidar as invalidarSitemap } from '../seo/seo.service.js'
import * as repositorio from './eventos.admin.repository.js'
import { verificar } from './eventos.prepublicacion.js'

function aFila(evento) {
  return {
    id: evento.id,
    slug: evento.slug,
    titulo: evento.titulo,
    fecha: evento.fecha,
    horaInicio: evento.horaInicio,
    duracionMinutos: evento.duracionMinutos,
    todoElDia: evento.todoElDia,
    categoria: evento.categoriaEvento,
    entradaLibre: evento.entradaLibre,
    costo: aNumero(evento.costo),
    estado: evento.estado,
    publicarEl: evento.publicarEl,
    destacado: evento.destacadoEnPortada,
    enviarAlBoletin: evento.enviarAlBoletin,
    cierreDeVias: evento.cierreDeVias,
    lugar: evento.sitio?.nombre ?? evento.lugarTexto,
    requiereInscripcion: evento.requiereInscripcion,
    aforo: evento.aforo,
    actualizadoEl: evento.fechaActualizacion,
    imagen: evento.imagenPortada
      ? {
          url: evento.imagenPortada.url,
          miniatura: evento.imagenPortada.urlMiniatura ?? evento.imagenPortada.url,
          alt: evento.imagenPortada.textoAlternativo,
        }
      : null,
  }
}

function aFicha(evento) {
  return {
    ...aFila(evento),
    descripcion: evento.descripcion,
    imagenPortadaId: evento.imagenPortadaId,
    sitioId: evento.sitioId,
    sitio: evento.sitio,
    lugarTexto: evento.lugarTexto,
    direccionTexto: evento.direccionTexto,
    urlInscripcion: evento.urlInscripcion,
    publico: evento.publico,
    organizador: evento.organizador,
    programacion: evento.programacion ?? [],
    seoTitulo: evento.seoTitulo,
    seoDescripcion: evento.seoDescripcion,
    prepublicacion: verificar(evento),
  }
}

export async function listar(usuario, consulta) {
  exigir(usuario, 'panel.ver')
  const paginacion = paginacionDe(consulta)

  const { filas, total } = await repositorio.listar(
    {
      estado: consulta.estado,
      categoria: consulta.categoria,
      sitioId: consulta.sitioId,
      destacado: consulta.destacado,
      desde: consulta.desde,
      hasta: consulta.hasta,
      orden: consulta.orden,
      texto: consulta.q,
    },
    paginacion,
  )

  const respuesta = listado(filas.map(aFila), paginacion, total)
  const estados = await repositorio.contarPorEstado()
  respuesta.conteos = Object.fromEntries(estados.map((e) => [e.estado, e._count.estado]))
  return respuesta
}

async function exigirEvento(id) {
  const evento = await repositorio.porId(id)
  if (!evento) throw new ErrorNoEncontrado('No encontramos ese evento')
  return evento
}

export async function detalle(usuario, id) {
  exigir(usuario, 'panel.ver')
  return aFicha(await exigirEvento(id))
}

/** Comprueba que el sitio enlazado existe antes de guardar. */
async function exigirSitioEnlazado(sitioId) {
  if (!sitioId) return
  const sitio = await prisma.sitio.findUnique({ where: { id: sitioId }, select: { id: true } })
  if (!sitio) throw new ErrorNoEncontrado('No encontramos el sitio que enlazaste al evento')
}

export async function crear(usuario, datos, req) {
  exigir(usuario, 'eventos.escribir')
  await exigirSitioEnlazado(datos.sitioId)

  const { slug, ...campos } = datos
  const evento = await repositorio.crear({
    ...campos,
    slug: await slugUnico(prisma.evento, slug ? aSlug(slug) : datos.titulo),
    estado: 'BORRADOR',
  })

  await registrarDesde(req, {
    accion: 'crear',
    entidad: 'evento',
    entidadId: evento.id,
    cambios: { despues: { titulo: evento.titulo, fecha: evento.fecha } },
  })

  return aFicha(evento)
}

export async function actualizar(usuario, id, datos, req) {
  exigir(usuario, 'eventos.escribir')
  const antes = await exigirEvento(id)
  if (datos.sitioId) await exigirSitioEnlazado(datos.sitioId)

  const { slug, ...campos } = datos
  const nuevoSlug = slug ? await slugUnico(prisma.evento, aSlug(slug), id) : undefined

  const evento = await repositorio.actualizar(id, {
    ...campos,
    ...(nuevoSlug ? { slug: nuevoSlug } : {}),
    /// Editar un evento no reabre la notificación ya enviada a Movilidad.
    ...(campos.cierreDeVias
      ? { cierreDeVias: { ...antes.cierreDeVias, ...campos.cierreDeVias } }
      : {}),
  })

  await registrarDesde(req, {
    accion: 'actualizar',
    entidad: 'evento',
    entidadId: id,
    cambios: calcularCambios(aFila(antes), aFila(evento)),
  })

  return aFicha(evento)
}

/** Lista de verificación previa a publicar. */
export async function prepublicacion(usuario, id) {
  exigir(usuario, 'panel.ver')
  const evento = await exigirEvento(id)

  return {
    evento: { id: evento.id, slug: evento.slug, titulo: evento.titulo, estado: evento.estado },
    ...verificar(evento),
  }
}

const MENSAJES = {
  PUBLICADO: 'El evento ya está en la agenda del portal',
  BORRADOR: 'El evento volvió a borrador y dejó de verse',
  PROGRAMADO: 'El evento quedó programado',
  CANCELADO: 'El evento quedó cancelado y el portal lo muestra como tal',
}

export async function cambiarEstado(usuario, id, { estado, motivo }, req) {
  exigir(usuario, 'eventos.publicar')
  const evento = await exigirEvento(id)

  if (estado === evento.estado) {
    return { ...aFila(evento), mensaje: `El evento ya estaba en ${estado.toLowerCase()}` }
  }

  if (estado === 'PUBLICADO') {
    const lista = verificar(evento)
    if (!lista.listo) {
      throw new ErrorReglaDeNegocio(
        'El evento no está listo para publicarse',
        { prepublicacion: lista.bloqueantes.map((b) => b.texto) },
        'EVENTO_INCOMPLETO',
      )
    }
  }

  const actualizado = await repositorio.actualizar(id, {
    estado,
    /// Publicar a mano deja sin efecto la publicación programada.
    ...(estado === 'PUBLICADO' ? { publicarEl: null } : {}),
  })

  invalidarSitemap()

  const { aviso, evento: publicado } =
    estado === 'PUBLICADO'
      ? await avisarCierreDeVias(actualizado, usuario)
      : { aviso: null, evento: actualizado }

  await registrarDesde(req, {
    accion: estado === 'PUBLICADO' ? 'publicar' : 'cambiar-estado',
    entidad: 'evento',
    entidadId: id,
    cambios: { antes: { estado: evento.estado }, despues: { estado, ...(motivo ? { motivo } : {}) } },
  })

  return { ...aFila(publicado), mensaje: MENSAJES[estado], avisoMovilidad: aviso }
}

/**
 * Programa la publicacion.
 *
 * No hace falta un job: la consulta publica ya trata PROGRAMADO con
 * `publicarEl` vencido como visible. Un job seria una pieza mas que puede
 * fallar justo el dia del evento.
 */
export async function programar(usuario, id, { publicarEl }, req) {
  exigir(usuario, 'eventos.publicar')
  const evento = await exigirEvento(id)

  if (publicarEl <= new Date()) {
    throw new ErrorReglaDeNegocio(
      'La fecha de publicación tiene que ser futura. Si quieres publicarlo ya, cambia el estado a publicado',
      { publicarEl: 'Debe ser futura' },
    )
  }
  if (publicarEl > evento.fecha) {
    throw new ErrorReglaDeNegocio(
      'No tiene sentido publicar el evento después de que ocurra',
      { publicarEl: 'Posterior a la fecha del evento' },
    )
  }

  const lista = verificar(evento)
  if (!lista.listo) {
    throw new ErrorReglaDeNegocio(
      'El evento no está listo: si se programa así, saldrá incompleto',
      { prepublicacion: lista.bloqueantes.map((b) => b.texto) },
      'EVENTO_INCOMPLETO',
    )
  }

  const actualizado = await repositorio.actualizar(id, { estado: 'PROGRAMADO', publicarEl })

  await registrarDesde(req, {
    accion: 'programar',
    entidad: 'evento',
    entidadId: id,
    cambios: { antes: { estado: evento.estado }, despues: { estado: 'PROGRAMADO', publicarEl } },
  })

  return {
    ...aFila(actualizado),
    mensaje: 'El evento se publicará solo en la fecha indicada',
  }
}

/**
 * Avisa a Movilidad del cierre de vias y anota la notificacion.
 *
 * El correo no puede tumbar la publicacion: si el servidor de correo esta
 * caido, el evento se publica igual y el fallo queda en el log para
 * reintentarlo a mano.
 *
 * Devuelve tambien el evento, porque la marca de notificacion se escribe aqui
 * y quien llama tiene que responder con ella puesta.
 */
async function avisarCierreDeVias(evento, usuario) {
  const cierre = evento.cierreDeVias
  if (!cierre?.aplica || cierre.notificadoAMovilidad) return { aviso: null, evento }

  const fechaNotificacion = new Date()

  try {
    await enviarPlantilla(
      config.correo.movilidad,
      plantillas.cierreDeVias({
        titulo: evento.titulo,
        fecha: evento.fecha,
        horaInicio: evento.horaInicio,
        lugar: evento.sitio?.nombre ?? evento.lugarTexto ?? evento.direccionTexto,
        tramo: cierre.tramo,
        publicadoPor: usuario.nombreCompleto,
      }),
    )
  } catch (error) {
    logger.error(`No se pudo avisar a Movilidad del cierre de vías del evento ${evento.id}`, {
      error: error.message,
    })
    return {
      aviso:
        'El evento se publicó, pero el aviso a Movilidad no salió. Reenvíalo desde el correo institucional.',
      evento,
    }
  }

  const anotado = await repositorio.actualizar(evento.id, {
    cierreDeVias: { ...cierre, notificadoAMovilidad: true, fechaNotificacion },
  })

  return { aviso: `Se avisó del cierre de vías a ${config.correo.movilidad}`, evento: anotado }
}

/** Elimina un evento. Lo que estuvo publicado se cancela, no se borra. */
export async function eliminar(usuario, id, req) {
  exigir(usuario, 'eventos.publicar')
  const evento = await exigirEvento(id)

  if (evento.estado === 'PUBLICADO') {
    throw new ErrorReglaDeNegocio(
      'Un evento publicado no se elimina: cancélalo para que quien ya tenía el plan se entere',
      null,
      'EVENTO_PUBLICADO',
    )
  }

  await repositorio.eliminar(id)
  await registrarDesde(req, {
    accion: 'eliminar',
    entidad: 'evento',
    entidadId: id,
    cambios: { antes: { titulo: evento.titulo, fecha: evento.fecha } },
  })

  return { eliminado: true, mensaje: `Se eliminó el evento «${evento.titulo}»` }
}
