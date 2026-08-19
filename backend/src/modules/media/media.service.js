/**
 * Banco de imagenes y documentos.
 *
 * Tres reglas del diseno viven aqui:
 *
 *  · **El texto alternativo es una lista de trabajo, no un campo mas.** El
 *    filtro `sinAlt` existe para que alguien pueda sentarse a describir las
 *    fotos que aun no se pueden leer con lector de pantalla.
 *  · **La cuota se avisa antes de llenarse.** Subir hasta reventar el disco y
 *    enterarse por un error de escritura no es una opcion: se comprueba el
 *    espacio antes de guardar y se avisa al pasar del 80 %.
 *  · **No se borra lo que esta en uso.** Antes de eliminar se consulta donde
 *    aparece el archivo; si aparece en algun sitio, se explica donde.
 */

import { ErrorNoEncontrado, ErrorReglaDeNegocio } from '../../shared/errors/index.js'
import { paginacionDe, listado } from '../../shared/utils/respuestas.js'
import { exigir } from '../../shared/lib/permisos.js'
import { registrarDesde } from '../../shared/lib/auditoria.js'
import { procesarAdjuntos } from '../../shared/lib/adjuntos.js'
import { almacenamiento, rutaDesdeUrl } from '../../shared/lib/almacenamiento.js'
import logger from '../../shared/lib/logger.js'
import * as repositorio from './media.repository.js'

/** A partir de este porcentaje de cuota el panel muestra el aviso. */
export const AVISO_CUOTA = 80

const MB = 1024 * 1024

/** Peso legible: «2,4 MB», «860 KB». */
export function pesoLegible(bytes) {
  const valor = Number(bytes ?? 0)
  if (valor >= 1024 * MB) return `${(valor / (1024 * MB)).toFixed(1).replace('.', ',')} GB`
  if (valor >= MB) return `${(valor / MB).toFixed(1).replace('.', ',')} MB`
  return `${Math.max(1, Math.round(valor / 1024))} KB`
}

function aFila(media) {
  return {
    id: media.id,
    url: media.url,
    miniatura: media.urlMiniatura ?? media.url,
    nombreArchivo: media.nombreArchivo,
    mimeType: media.mimeType,
    tipo: media.tipo,
    peso: pesoLegible(media.tamanoBytes),
    tamanoBytes: media.tamanoBytes,
    dimensiones: media.ancho && media.alto ? `${media.ancho} × ${media.alto}` : null,
    ancho: media.ancho,
    alto: media.alto,
    alt: media.textoAlternativo,
    categoriaGaleria: media.categoriaGaleria,
    credito: media.credito,
    anio: media.anio,
    esKitPrensa: media.esKitPrensa,
    coleccion: media.coleccion,
    subidoPor: media.subidoPor,
    subidoEl: media.fechaCreacion,
  }
}

export async function listar(usuario, consulta) {
  exigir(usuario, 'media.escribir')
  const paginacion = paginacionDe(consulta)

  const { filas, total } = await repositorio.listar(
    {
      tipo: consulta.tipo,
      coleccionId: consulta.coleccionId,
      categoria: consulta.categoria,
      kitPrensa: consulta.kitPrensa,
      sinAlt: consulta.sinAlt,
      texto: consulta.q,
    },
    paginacion,
  )

  const respuesta = listado(filas.map(aFila), paginacion, total)
  respuesta.pendientesDeAlt = await repositorio.sinAlt()
  return respuesta
}

async function exigirMedia(id) {
  const media = await repositorio.porId(id)
  if (!media) throw new ErrorNoEncontrado('No encontramos ese archivo')
  return media
}

export async function detalle(usuario, id) {
  exigir(usuario, 'media.escribir')
  return aFila(await exigirMedia(id))
}

/**
 * Estado del almacenamiento: lo consumido, la cuota y el aviso.
 *
 * El peso se toma de lo declarado en base de datos, que es lo que el panel
 * puede desglosar por archivo; el disco solo se consulta para contrastar.
 */
export async function almacenamientoUsado(usuario) {
  exigir(usuario, 'media.escribir')

  const [{ bytes, archivos }, sinDescribir] = await Promise.all([
    repositorio.consumo(),
    repositorio.sinAlt(),
  ])

  const cuota = almacenamiento.cuotaBytes
  const porcentaje = cuota ? Math.min(100, Math.round((bytes / cuota) * 100)) : 0

  return {
    archivos,
    usadoBytes: bytes,
    usado: pesoLegible(bytes),
    cuotaBytes: cuota,
    cuota: pesoLegible(cuota),
    disponible: pesoLegible(Math.max(0, cuota - bytes)),
    porcentaje,
    pendientesDeAlt: sinDescribir,
    aviso:
      porcentaje >= AVISO_CUOTA
        ? `El banco de archivos va por el ${porcentaje} % de la cuota. Conviene depurar lo que ya no se usa.`
        : null,
  }
}

/**
 * Sube uno o varios archivos.
 *
 * La cuota se comprueba con el lote completo por delante: aceptar la mitad de
 * una subida y rechazar el resto deja al editor sin saber que quedo guardado.
 */
export async function subir(usuario, archivos, datos, req) {
  exigir(usuario, 'media.escribir')

  if (!archivos?.length) {
    throw new ErrorReglaDeNegocio('Elige al menos un archivo para subir', {
      archivos: 'Requerido',
    })
  }

  const cuota = almacenamiento.cuotaBytes
  if (cuota) {
    const { bytes } = await repositorio.consumo()
    const entrante = archivos.reduce((suma, archivo) => suma + (archivo.size ?? 0), 0)
    if (bytes + entrante > cuota) {
      throw new ErrorReglaDeNegocio(
        `No hay espacio: quedan ${pesoLegible(cuota - bytes)} y la subida pesa ${pesoLegible(entrante)}`,
        null,
        'CUOTA_SUPERADA',
      )
    }
  }

  const preparados = await procesarAdjuntos(archivos, {
    carpeta: datos.carpeta ?? 'panel',
    subidoPorId: usuario.id,
    credito: datos.credito ?? null,
  })

  const filas = preparados.map((fila) => ({
    ...fila,
    textoAlternativo: datos.textoAlternativo ?? null,
    categoriaGaleria: datos.categoriaGaleria ?? null,
    coleccionId: datos.coleccionId ?? null,
    anio: datos.anio ?? null,
    esKitPrensa: datos.esKitPrensa ?? false,
  }))

  const creados = await repositorio.crearVarios(filas)

  await registrarDesde(req, {
    accion: 'subir',
    entidad: 'media',
    entidadId: creados[0]?.id ?? null,
    cambios: { despues: { archivos: creados.length } },
  })

  const sinDescribir = creados.filter((m) => !m.textoAlternativo && m.tipo === 'FOTOGRAFIA').length

  return {
    datos: creados.map(aFila),
    mensaje:
      creados.length === 1
        ? 'Archivo subido'
        : `Se subieron ${creados.length} archivos`,
    /// Recordatorio, no bloqueo: describir la foto es parte del trabajo.
    aviso: sinDescribir
      ? `${sinDescribir === 1 ? 'Falta el texto alternativo de una fotografía' : `Faltan los textos alternativos de ${sinDescribir} fotografías`}`
      : null,
  }
}

/** Edita los metadatos: alt, credito, coleccion, kit de prensa. */
export async function actualizar(usuario, id, datos, req) {
  exigir(usuario, 'media.escribir')
  const antes = await exigirMedia(id)

  if (datos.coleccionId) await exigirColeccion(datos.coleccionId)

  const media = await repositorio.actualizar(id, datos)

  await registrarDesde(req, {
    accion: 'actualizar',
    entidad: 'media',
    entidadId: id,
    cambios: {
      antes: { textoAlternativo: antes.textoAlternativo, credito: antes.credito },
      despues: { textoAlternativo: media.textoAlternativo, credito: media.credito },
    },
  })

  return aFila(media)
}

/** Donde aparece el archivo. */
export async function usos(usuario, id) {
  exigir(usuario, 'media.escribir')
  const media = await exigirMedia(id)
  const detalle = await repositorio.usos(id)

  return { archivo: aFila(media), ...detalle, total: contarUsos(detalle), texto: textoUsos(detalle) }
}

function contarUsos(usos) {
  return (
    usos.portadaSitios.length +
    usos.enSitios.length +
    usos.portadaEventos.length +
    usos.portadaRecorridos.length +
    usos.portadaColecciones.length +
    usos.enSolicitudes +
    usos.enPqrs +
    usos.enAportes
  )
}

/** Redacta donde se usa el archivo, para poder decirlo en un solo renglon. */
function textoUsos(usos) {
  const partes = []
  const nombres = [
    ...usos.portadaSitios.map((s) => s.nombre),
    ...usos.enSitios.map((s) => s.nombre),
    ...usos.portadaEventos.map((e) => e.titulo),
    ...usos.portadaRecorridos.map((r) => r.nombre),
    ...usos.portadaColecciones.map((c) => c.nombre),
  ]
  const unicos = [...new Set(nombres)]

  if (unicos.length) partes.push(unicos.slice(0, 3).join(', '))
  if (unicos.length > 3) partes.push(`y ${unicos.length - 3} más`)
  if (usos.enSolicitudes) partes.push(`${usos.enSolicitudes} solicitud(es) de registro`)
  if (usos.enPqrs) partes.push(`${usos.enPqrs} PQRS`)
  if (usos.enAportes) partes.push(`${usos.enAportes} aporte(s) ciudadano(s)`)

  return partes.length ? partes.join(' · ') : 'No se está usando en ninguna parte'
}

/**
 * Elimina un archivo del banco.
 *
 * Solo si nadie lo usa. Borrar una foto que es la portada de un sitio
 * publicado deja un hueco en el portal que nadie va a notar hasta que un
 * visitante lo vea.
 */
export async function eliminar(usuario, id, req) {
  exigir(usuario, 'media.eliminar')
  const media = await exigirMedia(id)
  const detalle = await repositorio.usos(id)

  if (contarUsos(detalle)) {
    throw new ErrorReglaDeNegocio(
      `Ese archivo está en uso: ${textoUsos(detalle)}. Quítalo de ahí antes de eliminarlo`,
      { usos: textoUsos(detalle) },
      'ARCHIVO_EN_USO',
    )
  }

  await repositorio.eliminar(id)
  await borrarDelDisco(media)

  await registrarDesde(req, {
    accion: 'eliminar',
    entidad: 'media',
    entidadId: id,
    cambios: { antes: { nombreArchivo: media.nombreArchivo, url: media.url } },
  })

  return { eliminado: true, mensaje: `Se eliminó «${media.nombreArchivo}»` }
}

/**
 * Borra el archivo fisico y su miniatura.
 *
 * Si el disco falla, la fila ya no existe y el registro es lo que manda: se
 * anota el huerfano en el log en vez de tumbar la peticion.
 */
async function borrarDelDisco(media) {
  for (const url of [media.url, media.urlMiniatura]) {
    const ruta = rutaDesdeUrl(url)
    if (!ruta) continue
    try {
      await almacenamiento.eliminar(ruta)
    } catch (error) {
      logger.aviso(`No se pudo borrar el archivo ${ruta}: ${error.message}`)
    }
  }
}

// --- Colecciones ----------------------------------------------------------

const aColeccion = (coleccion) => ({
  id: coleccion.id,
  nombre: coleccion.nombre,
  descripcion: coleccion.descripcion,
  archivos: coleccion._count?.archivos ?? 0,
  portada: coleccion.portadaMedia
    ? {
        url: coleccion.portadaMedia.url,
        miniatura: coleccion.portadaMedia.urlMiniatura ?? coleccion.portadaMedia.url,
      }
    : null,
})

export async function colecciones(usuario) {
  exigir(usuario, 'media.escribir')
  return { datos: (await repositorio.colecciones()).map(aColeccion) }
}

async function exigirColeccion(id) {
  const encontrada = (await repositorio.colecciones()).find((c) => c.id === id)
  if (!encontrada) throw new ErrorNoEncontrado('No encontramos esa colección')
  return encontrada
}

export async function crearColeccion(usuario, datos, req) {
  exigir(usuario, 'media.escribir')
  const coleccion = await repositorio.crearColeccion(datos)

  await registrarDesde(req, {
    accion: 'crear',
    entidad: 'coleccion',
    entidadId: coleccion.id,
    cambios: { despues: { nombre: coleccion.nombre } },
  })

  return coleccion
}

export async function actualizarColeccion(usuario, id, datos, req) {
  exigir(usuario, 'media.escribir')
  await exigirColeccion(id)

  const coleccion = await repositorio.actualizarColeccion(id, datos)
  await registrarDesde(req, {
    accion: 'actualizar',
    entidad: 'coleccion',
    entidadId: id,
    cambios: { despues: datos },
  })

  return coleccion
}

/** Solo se elimina una colección vacía: si no, se perderia la clasificación. */
export async function eliminarColeccion(usuario, id, req) {
  exigir(usuario, 'media.eliminar')
  const coleccion = await exigirColeccion(id)

  const dentro = await repositorio.contarEnColeccion(id)
  if (dentro) {
    throw new ErrorReglaDeNegocio(
      `La colección tiene ${dentro} ${dentro === 1 ? 'archivo' : 'archivos'}. Muévelos antes de eliminarla`,
      null,
      'COLECCION_CON_ARCHIVOS',
    )
  }

  await repositorio.eliminarColeccion(id)
  await registrarDesde(req, {
    accion: 'eliminar',
    entidad: 'coleccion',
    entidadId: id,
    cambios: { antes: { nombre: coleccion.nombre } },
  })

  return { eliminado: true, mensaje: `Se eliminó la colección «${coleccion.nombre}»` }
}
