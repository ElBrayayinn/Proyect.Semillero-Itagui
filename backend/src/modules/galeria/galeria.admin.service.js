/**
 * Bandeja de aportes fotográficos.
 *
 * Aprobar un aporte es publicar fotos de un ciudadano con su nombre encima,
 * así que este service exige dos cosas antes de dejarlas salir: que exista
 * autorización de tratamiento de datos y que se les asigne una categoría de
 * galería. Sin categoría no aparecerían en ninguna parte, y aprobarlas sería
 * decirle al ciudadano que su foto está publicada cuando no lo está.
 */

import { ErrorNoEncontrado, ErrorReglaDeNegocio } from '../../shared/errors/index.js'
import { paginacionDe, listado } from '../../shared/utils/respuestas.js'
import { exigir } from '../../shared/lib/permisos.js'
import { registrarDesde } from '../../shared/lib/auditoria.js'
import * as repositorio from './galeria.admin.repository.js'

const aFila = (aporte) => ({
  id: aporte.id,
  autor: aporte.nombreAutor,
  correo: aporte.correoAutor,
  mensaje: aporte.mensaje,
  estado: aporte.estado,
  autorizaDatos: aporte.aceptaTratamientoDatos,
  fechaAutorizacion: aporte.fechaTratamientoDatos,
  recibidoEl: aporte.fechaCreacion,
  fotografias: aporte.archivos.map(({ media }) => ({
    id: media.id,
    url: media.url,
    miniatura: media.urlMiniatura ?? media.url,
    nombreArchivo: media.nombreArchivo,
    dimensiones: media.ancho && media.alto ? `${media.ancho} × ${media.alto}` : null,
    alt: media.textoAlternativo,
    categoriaGaleria: media.categoriaGaleria,
    credito: media.credito,
    /// Ya visible en la galería pública.
    publicada: Boolean(media.categoriaGaleria),
  })),
})

export async function listar(usuario, consulta) {
  exigir(usuario, 'resenas.moderar')
  const paginacion = paginacionDe(consulta)

  const { filas, total } = await repositorio.listar(
    { estado: consulta.estado, texto: consulta.q },
    paginacion,
  )

  const respuesta = listado(filas.map(aFila), paginacion, total)
  const estados = await repositorio.contarPorEstado()
  respuesta.conteos = Object.fromEntries(estados.map((e) => [e.estado, e._count.estado]))
  return respuesta
}

async function exigirAporte(id) {
  const aporte = await repositorio.porId(id)
  if (!aporte) throw new ErrorNoEncontrado('No encontramos ese aporte')
  return aporte
}

export async function detalle(usuario, id) {
  exigir(usuario, 'resenas.moderar')
  return aFila(await exigirAporte(id))
}

/** Aprueba el aporte y publica sus fotografías en la galería. */
export async function aprobar(usuario, id, datos, req) {
  exigir(usuario, 'resenas.moderar')
  const aporte = await exigirAporte(id)

  if (aporte.estado === 'APROBADO') {
    return { ...aFila(aporte), mensaje: 'Ese aporte ya estaba aprobado' }
  }
  if (!aporte.aceptaTratamientoDatos) {
    throw new ErrorReglaDeNegocio(
      'El aporte no tiene autorización de tratamiento de datos: no se puede publicar con el nombre del autor',
      null,
      'SIN_AUTORIZACION',
    )
  }

  const disponibles = aporte.archivos.map(({ media }) => media.id)
  const mediaIds = datos.mediaIds?.length ? datos.mediaIds : disponibles

  const ajeno = mediaIds.find((mediaId) => !disponibles.includes(mediaId))
  if (ajeno) {
    throw new ErrorReglaDeNegocio(`La fotografía ${ajeno} no pertenece a este aporte`, {
      mediaIds: 'Archivo ajeno al aporte',
    })
  }

  const aprobado = await repositorio.aprobar(id, {
    mediaIds,
    categoriaGaleria: datos.categoriaGaleria,
    /// El crédito lleva el nombre de quien la tomó, salvo que se corrija.
    credito: datos.credito ?? aporte.nombreAutor,
    coleccionId: datos.coleccionId,
    anio: datos.anio,
  })

  await registrarDesde(req, {
    accion: 'aprobar-aporte',
    entidad: 'aporte',
    entidadId: id,
    cambios: { despues: { fotografias: mediaIds.length, categoria: datos.categoriaGaleria } },
  })

  const sinAlt = aprobado.archivos.filter(
    ({ media }) => mediaIds.includes(media.id) && !media.textoAlternativo,
  ).length

  return {
    ...aFila(aprobado),
    mensaje: `Se publicaron ${mediaIds.length} fotografía(s) en la galería`,
    aviso: sinAlt
      ? `Faltan ${sinAlt} texto(s) alternativo(s). Descríbelas desde el banco de archivos.`
      : null,
  }
}

/** Rechaza el aporte y retira sus fotos de la galería. */
export async function rechazar(usuario, id, { motivo }, req) {
  exigir(usuario, 'resenas.moderar')
  const aporte = await exigirAporte(id)

  if (aporte.estado === 'RECHAZADO') {
    return { ...aFila(aporte), mensaje: 'Ese aporte ya estaba rechazado' }
  }

  const rechazado = await repositorio.rechazar(
    id,
    aporte.archivos.map(({ media }) => media.id),
  )

  await registrarDesde(req, {
    accion: 'rechazar-aporte',
    entidad: 'aporte',
    entidadId: id,
    cambios: { antes: { estado: aporte.estado }, despues: { estado: 'RECHAZADO', motivo } },
  })

  return {
    ...aFila(rechazado),
    mensaje: 'El aporte quedó rechazado y sus fotografías salieron de la galería',
  }
}
