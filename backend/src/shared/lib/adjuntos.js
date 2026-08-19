/**
 * Adjuntos de los formularios ciudadanos.
 *
 * Convierte lo que llega por multipart en filas de `media` listas para
 * guardar: las imagenes pasan por webp con miniatura y los PDF se archivan tal
 * cual. Lo usan la galeria, las solicitudes de registro y las PQRS, que
 * reciben archivos por caminos distintos pero los guardan igual.
 */

import { procesarFotografia, guardarDocumento, esImagen } from './imagenes.js'

/**
 * @param {Array<{buffer:Buffer, originalname:string, mimetype:string}>} archivos
 * @param {{carpeta:string, subidoPorId?:number|null, credito?:string|null}} opciones
 * @returns {Promise<Array<object>>} Datos de `media`, en el mismo orden.
 */
export async function procesarAdjuntos(archivos = [], { carpeta, subidoPorId = null, credito = null }) {
  const filas = []

  for (const archivo of archivos) {
    const guardado = esImagen(archivo.mimetype)
      ? await procesarFotografia(archivo.buffer, {
          nombreOriginal: archivo.originalname,
          carpeta,
        })
      : await guardarDocumento(archivo.buffer, {
          nombreOriginal: archivo.originalname,
          mimeType: archivo.mimetype,
          carpeta,
        })

    filas.push({
      url: guardado.url,
      urlMiniatura: guardado.urlMiniatura,
      nombreArchivo: archivo.originalname.slice(0, 255),
      mimeType: guardado.mimeType,
      tamanoBytes: guardado.tamanoBytes,
      ancho: guardado.ancho,
      alto: guardado.alto,
      tipo: esImagen(archivo.mimetype) ? 'FOTOGRAFIA' : 'DOCUMENTO',
      credito,
      subidoPorId,
    })
  }

  return filas
}

export default procesarAdjuntos
