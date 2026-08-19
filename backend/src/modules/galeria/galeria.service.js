/**
 * Galeria del portal y aportes ciudadanos.
 *
 * El kit de prensa es la misma galeria filtrada por la bandera `esKitPrensa`:
 * material que la Alcaldia autoriza a reutilizar, en alta resolucion y con su
 * credito. Por eso la respuesta del kit incluye siempre el credito y las
 * dimensiones, que es lo que un periodista necesita antes de descargar.
 *
 * Los aportes entran como PENDIENTE y no aparecen en la galeria hasta que
 * alguien del panel los aprueba.
 */

import { ErrorReglaDeNegocio } from '../../shared/errors/index.js'
import { paginacionDe, listado } from '../../shared/utils/respuestas.js'
import { procesarFotografia } from '../../shared/lib/imagenes.js'
import { verificarLote } from '../../shared/middleware/subidas.js'
import logger from '../../shared/lib/logger.js'
import * as repositorio from './galeria.repository.js'

/** Una fotografia tal como la consume la retícula de la galería. */
const aFoto = (media) => ({
  id: media.id,
  url: media.url,
  miniatura: media.urlMiniatura ?? media.url,
  alt: media.textoAlternativo,
  categoria: media.categoriaGaleria,
  credito: media.credito,
  anio: media.anio,
  ancho: media.ancho,
  alto: media.alto,
  tipo: media.tipo,
  kitPrensa: media.esKitPrensa,
  coleccion: media.coleccion,
})

export async function listar(consulta) {
  const paginacion = paginacionDe({ ...consulta, limite: consulta.limite ?? 24 })
  const { filas, total } = await repositorio.listar(
    { categoria: consulta.categoria, tipo: consulta.tipo, coleccionId: consulta.coleccionId },
    paginacion,
  )

  const respuesta = listado(filas.map(aFoto), paginacion, total)

  // Los filtros salen de lo que hay, no de una lista quemada: si no hay fotos
  // de deporte, el filtro «deporte» no aparece.
  const categorias = await repositorio.categoriasConMaterial()
  respuesta.filtros = {
    categorias: categorias.map((c) => ({ categoria: c.categoriaGaleria, total: c._count._all })),
  }
  return respuesta
}

/** Kit de prensa: material en alta resolución, con crédito y dimensiones. */
export async function kitPrensa(consulta = {}) {
  const paginacion = paginacionDe({ ...consulta, limite: consulta.limite ?? 24 })
  const { filas, total } = await repositorio.listar(
    { kitPrensa: true, categoria: consulta.categoria },
    paginacion,
  )

  const respuesta = listado(filas.map(aFoto), paginacion, total)
  respuesta.uso =
    'Material de libre uso periodístico con crédito a la Alcaldía de Itagüí. No se autoriza su uso comercial.'
  return respuesta
}

export async function colecciones() {
  const filas = await repositorio.colecciones()
  return {
    datos: filas.map((c) => ({
      id: c.id,
      nombre: c.nombre,
      descripcion: c.descripcion,
      totalArchivos: c._count.archivos,
      portada: c.portadaMedia
        ? {
            url: c.portadaMedia.url,
            miniatura: c.portadaMedia.urlMiniatura ?? c.portadaMedia.url,
            alt: c.portadaMedia.textoAlternativo,
          }
        : null,
    })),
  }
}

/**
 * Recibe un envio ciudadano de fotografias.
 *
 * Las imagenes se convierten a webp con miniatura antes de guardarse, igual
 * que las del panel: si alguien manda cuatro fotos de 2 MB desde el celular,
 * el portal no termina sirviendo ocho megabytes.
 */
export async function crearAporte(datos, archivos) {
  verificarLote(archivos, { minimo: 1, maximo: 10 })

  const noImagenes = archivos.filter((a) => !a.mimetype?.startsWith('image/'))
  if (noImagenes.length) {
    throw new ErrorReglaDeNegocio('Solo se aceptan fotografías en este formulario', {
      archivos: 'Adjunta imágenes JPG, PNG o WebP',
    })
  }

  const procesadas = []
  for (const archivo of archivos) {
    const imagen = await procesarFotografia(archivo.buffer, {
      nombreOriginal: archivo.originalname,
      carpeta: 'aportes',
    })
    procesadas.push({
      url: imagen.url,
      urlMiniatura: imagen.urlMiniatura,
      nombreArchivo: archivo.originalname.slice(0, 255),
      mimeType: imagen.mimeType,
      tamanoBytes: imagen.tamanoBytes,
      ancho: imagen.ancho,
      alto: imagen.alto,
      tipo: 'FOTOGRAFIA',
      /// Sin categoria de galeria: la asigna quien modere, si la aprueba.
      credito: datos.nombreAutor,
      anio: new Date().getFullYear(),
    })
  }

  const aporte = await repositorio.crearAporte(
    {
      nombreAutor: datos.nombreAutor,
      correoAutor: datos.correoAutor,
      mensaje: datos.mensaje,
      estado: 'PENDIENTE',
      aceptaTratamientoDatos: true,
      fechaTratamientoDatos: new Date(),
    },
    procesadas,
  )

  logger.info(`Aporte fotográfico recibido de ${datos.correoAutor}`, {
    aporteId: aporte.id,
    archivos: procesadas.length,
  })

  return {
    id: aporte.id,
    estado: aporte.estado,
    totalArchivos: procesadas.length,
    mensaje:
      'Gracias por compartir tus fotografías. Las revisaremos y te avisaremos si se publican en la galería',
  }
}
