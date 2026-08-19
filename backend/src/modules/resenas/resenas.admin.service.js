/**
 * Bandeja de moderación de reseñas.
 *
 * Moderar mueve la calificación del sitio, y por eso el recálculo va siempre
 * pegado a la decisión: aprobar suma la reseña al promedio, rechazar una que
 * ya estaba aprobada la resta. Si el recálculo quedara para después, el portal
 * mostraría estrellas que no corresponden a las opiniones visibles.
 */

import { ErrorNoEncontrado, ErrorReglaDeNegocio } from '../../shared/errors/index.js'
import { paginacionDe, listado } from '../../shared/utils/respuestas.js'
import { exigir } from '../../shared/lib/permisos.js'
import { registrarDesde } from '../../shared/lib/auditoria.js'
import * as repositorio from './resenas.admin.repository.js'
import { recalcularCalificacion } from './resenas.repository.js'

const aFila = (resena) => ({
  id: resena.id,
  calificacion: resena.calificacion,
  comentario: resena.comentario,
  nombre: resena.nombreVisitante,
  correo: resena.correoVisitante,
  estado: resena.estado,
  sitio: resena.sitio,
  moderadaPor: resena.moderadaPor,
  fecha: resena.fechaCreacion,
})

export async function listar(usuario, consulta) {
  exigir(usuario, 'resenas.moderar')
  const paginacion = paginacionDe(consulta)

  const { filas, total } = await repositorio.listar(
    {
      estado: consulta.estado,
      sitioId: consulta.sitioId,
      calificacion: consulta.calificacion,
      texto: consulta.q,
    },
    paginacion,
  )

  const respuesta = listado(filas.map(aFila), paginacion, total)
  const estados = await repositorio.contarPorEstado()
  respuesta.conteos = Object.fromEntries(estados.map((e) => [e.estado, e._count.estado]))
  return respuesta
}

async function exigirResena(id) {
  const resena = await repositorio.porId(id)
  if (!resena) throw new ErrorNoEncontrado('No encontramos esa reseña')
  return resena
}

export async function detalle(usuario, id) {
  exigir(usuario, 'resenas.moderar')
  return aFila(await exigirResena(id))
}

/** Aprueba o rechaza una reseña y deja la calificación del sitio al día. */
export async function moderar(usuario, id, { estado, motivo }, req) {
  exigir(usuario, 'resenas.moderar')
  const resena = await exigirResena(id)

  if (resena.estado === estado) {
    return { ...aFila(resena), mensaje: `La reseña ya estaba ${estado.toLowerCase()}` }
  }

  const moderada = await repositorio.moderar(id, estado, usuario.id)
  const calificacion = await recalcularCalificacion(resena.sitio.id)

  await registrarDesde(req, {
    accion: estado === 'APROBADA' ? 'aprobar-resena' : 'rechazar-resena',
    entidad: 'resena',
    entidadId: id,
    cambios: {
      antes: { nombre: resena.sitio.nombre, estado: resena.estado },
      despues: { estado, ...(motivo ? { motivo } : {}) },
    },
  })

  return {
    ...aFila(moderada),
    calificacionDelSitio: calificacion,
    mensaje:
      estado === 'APROBADA'
        ? `La reseña ya se ve en «${resena.sitio.nombre}»`
        : 'La reseña no se publicará',
  }
}

/** Moderación en lote: la bandeja se despacha de a varias. */
export async function moderarLote(usuario, { ids, estado }, req) {
  exigir(usuario, 'resenas.moderar')

  const resenas = []
  for (const id of ids) resenas.push(await exigirResena(id))

  for (const resena of resenas) {
    if (resena.estado !== estado) await repositorio.moderar(resena.id, estado, usuario.id)
  }

  /// Un recálculo por sitio, no uno por reseña.
  const sitios = [...new Set(resenas.map((r) => r.sitio.id))]
  for (const sitioId of sitios) await recalcularCalificacion(sitioId)

  await registrarDesde(req, {
    accion: estado === 'APROBADA' ? 'aprobar-resena' : 'rechazar-resena',
    entidad: 'resena',
    cambios: { despues: { estado, resenas: ids } },
  })

  return {
    moderadas: resenas.length,
    mensaje: `Se ${estado === 'APROBADA' ? 'aprobaron' : 'rechazaron'} ${resenas.length} reseña(s)`,
  }
}

/**
 * Elimina una reseña.
 *
 * Solo lo ya rechazado: borrar una opinión visible sin dejar rastro no es
 * moderar. Lo que se quiere quitar del portal se rechaza primero.
 */
export async function eliminar(usuario, id, req) {
  exigir(usuario, 'resenas.moderar')
  const resena = await exigirResena(id)

  if (resena.estado !== 'RECHAZADA') {
    throw new ErrorReglaDeNegocio(
      'Solo se eliminan reseñas ya rechazadas. Recházala primero',
      null,
      'RESENA_NO_RECHAZADA',
    )
  }

  await repositorio.eliminar(id)
  await registrarDesde(req, {
    accion: 'eliminar',
    entidad: 'resena',
    entidadId: id,
    cambios: { antes: { sitio: resena.sitio.slug, nombre: resena.nombreVisitante } },
  })

  return { eliminado: true, mensaje: 'Se eliminó la reseña' }
}
