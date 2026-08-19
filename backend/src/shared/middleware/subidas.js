/**
 * Subida de archivos.
 *
 * Los limites los fija el diseno: 2 MB por fotografia en los formularios
 * publicos, 20 MB en el panel y 5 MB por documento PDF. Los archivos viajan en
 * memoria porque el siguiente paso siempre es convertirlos a webp; nada toca
 * el disco antes de pasar por `imagenes.js`.
 */

import multer from 'multer'

import config from '../../config/index.js'
import { ErrorArchivoGrande, ErrorReglaDeNegocio } from '../errors/index.js'

const IMAGENES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/heic', 'image/heif']
const DOCUMENTOS = ['application/pdf']

function filtro(permitidos, descripcion) {
  return (_req, archivo, listo) => {
    if (permitidos.includes(archivo.mimetype)) return listo(null, true)
    listo(new ErrorReglaDeNegocio(`Solo se aceptan ${descripcion}`, { archivo: archivo.originalname }))
  }
}

/** Fotografias del formulario ciudadano: hasta 10 archivos de 2 MB. */
export const fotosPublicas = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: config.subidas.fotoPublica, files: 10 },
  fileFilter: filtro(IMAGENES, 'imágenes JPG, PNG o WebP'),
})

/** Multimedia del panel: hasta 20 archivos de 20 MB. */
export const fotosPanel = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: config.subidas.fotoPanel, files: 20 },
  fileFilter: filtro(IMAGENES, 'imágenes JPG, PNG o WebP'),
})

/** Documentos PDF: camara de comercio, autorizacion de imagenes, adjuntos de PQRS. */
export const documentos = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: config.subidas.documento, files: 5 },
  fileFilter: filtro(DOCUMENTOS, 'documentos en PDF'),
})

/** Formularios con imagenes y documentos mezclados (solicitud de registro). */
export const mixto = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: config.subidas.fotoPanel, files: 15 },
  fileFilter: filtro([...IMAGENES, ...DOCUMENTOS], 'imágenes o documentos PDF'),
})

/** Adjuntos de una PQRS: hasta 5 archivos de 5 MB, imagenes o PDF. */
export const adjuntosPqrs = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: config.subidas.documento, files: 5 },
  fileFilter: filtro([...IMAGENES, ...DOCUMENTOS], 'imágenes o documentos PDF'),
})

/**
 * Comprueba los limites que multer no puede: minimo de archivos y peso por
 * tipo dentro de un formulario mixto.
 *
 * @param {Array} archivos
 * @param {{minimo?:number, maximo?:number, pesoImagen?:number}} reglas
 */
export function verificarLote(archivos = [], reglas = {}) {
  const { minimo = 0, maximo = Infinity, pesoImagen = config.subidas.fotoPanel } = reglas

  if (archivos.length < minimo) {
    throw new ErrorReglaDeNegocio(
      `Adjunta al menos ${minimo} ${minimo === 1 ? 'archivo' : 'archivos'}`,
      { archivos: `Mínimo ${minimo}` },
    )
  }
  if (archivos.length > maximo) {
    throw new ErrorReglaDeNegocio(`Puedes adjuntar como máximo ${maximo} archivos`, {
      archivos: `Máximo ${maximo}`,
    })
  }
  for (const archivo of archivos) {
    if (archivo.mimetype?.startsWith('image/') && archivo.size > pesoImagen) {
      throw new ErrorArchivoGrande(
        `La imagen «${archivo.originalname}» supera los ${Math.round(pesoImagen / 1024 / 1024)} MB`,
      )
    }
  }
}
