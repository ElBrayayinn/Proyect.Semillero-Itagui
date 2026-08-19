/**
 * Procesamiento de imagenes.
 *
 * Toda fotografia que entra al portal se convierte a webp y se le genera una
 * miniatura: la ficha carga la grande y el mosaico la pequena. Un JPG de
 * camara de 6 MB termina pesando unos cientos de kilobytes, que es lo que hace
 * usable el portal desde un celular con datos.
 */

import sharp from 'sharp'

import almacenamiento from './almacenamiento.js'

/** Lado mayor de la imagen que se publica. */
export const ANCHO_MAXIMO = 1920
/** Lado mayor de la miniatura del mosaico y del panel. */
export const ANCHO_MINIATURA = 480

const CALIDAD = 82

/** ¿El archivo es una imagen que sabemos convertir? */
export const esImagen = (mimeType) =>
  /^image\/(jpeg|jpg|png|webp|avif|gif|tiff)$/i.test(String(mimeType ?? ''))

/**
 * Convierte a webp, genera miniatura y sube ambas.
 *
 * @param {Buffer} buffer
 * @param {{nombreOriginal:string, carpeta?:string}} opciones
 * @returns {Promise<{url:string, urlMiniatura:string, ancho:number, alto:number,
 *                    tamanoBytes:number, mimeType:string}>}
 */
export async function procesarFotografia(buffer, { nombreOriginal, carpeta = 'sitios' }) {
  const original = sharp(buffer, { failOn: 'none' }).rotate()
  const metadatos = await original.metadata()

  const grande = await original
    .clone()
    .resize({ width: ANCHO_MAXIMO, withoutEnlargement: true })
    .webp({ quality: CALIDAD })
    .toBuffer({ resolveWithObject: true })

  const miniatura = await sharp(buffer, { failOn: 'none' })
    .rotate()
    .resize({ width: ANCHO_MINIATURA, withoutEnlargement: true })
    .webp({ quality: 70 })
    .toBuffer()

  const guardada = await almacenamiento.guardar(grande.data, {
    nombreOriginal,
    carpeta,
    extension: '.webp',
    mimeType: 'image/webp',
  })

  const guardadaMiniatura = await almacenamiento.guardar(miniatura, {
    nombreOriginal: `mini-${nombreOriginal}`,
    carpeta: `${carpeta}/miniaturas`,
    extension: '.webp',
    mimeType: 'image/webp',
  })

  return {
    url: guardada.url,
    urlMiniatura: guardadaMiniatura.url,
    ancho: grande.info.width ?? metadatos.width ?? null,
    alto: grande.info.height ?? metadatos.height ?? null,
    tamanoBytes: guardada.tamanoBytes + guardadaMiniatura.tamanoBytes,
    mimeType: 'image/webp',
  }
}

/** Guarda un archivo que no es imagen (PDF de camara de comercio, por ejemplo). */
export async function guardarDocumento(buffer, { nombreOriginal, mimeType, carpeta = 'documentos' }) {
  const guardado = await almacenamiento.guardar(buffer, { nombreOriginal, carpeta, mimeType })
  return {
    url: guardado.url,
    urlMiniatura: null,
    ancho: null,
    alto: null,
    tamanoBytes: guardado.tamanoBytes,
    mimeType,
  }
}
