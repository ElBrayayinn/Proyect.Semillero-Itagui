/**
 * Manejador central de errores.
 *
 * Formato unico de salida: `{error:{codigo, mensaje, detalles}}`. Los errores
 * previstos (4xx) muestran su mensaje; los imprevistos (5xx) muestran uno
 * generico y el detalle se queda en el log. En produccion nunca sale una traza.
 */

import { ZodError } from 'zod'
import multer from 'multer'

import config from '../../config/index.js'
import logger from '../lib/logger.js'
import { ErrorApp, ErrorArchivoGrande, ErrorNoEncontrado } from '../errors/index.js'

/** Errores de zod → `{campo: mensaje}`, que es lo que el frontend marca en los inputs. */
export function detallesDeZod(error) {
  const detalles = {}
  for (const problema of error.issues) {
    const campo = problema.path.join('.') || 'general'
    /// Se conserva el primer mensaje por campo: el input muestra uno solo.
    if (!detalles[campo]) detalles[campo] = problema.message
  }
  return detalles
}

/** Traduce los errores conocidos de Prisma a errores de dominio. */
function desdePrisma(error) {
  const codigo = error?.code
  if (codigo === 'P2002') {
    const campos = error.meta?.target
    const lista = Array.isArray(campos) ? campos.join(', ') : String(campos ?? 'el registro')
    return {
      estado: 409,
      codigo: 'CONFLICTO',
      mensaje: `Ya existe un registro con ese valor en ${lista}`,
      detalles: null,
    }
  }
  if (codigo === 'P2025') {
    return {
      estado: 404,
      codigo: 'NO_ENCONTRADO',
      mensaje: 'No encontramos el registro que intentas modificar',
      detalles: null,
    }
  }
  if (codigo === 'P2003') {
    return {
      estado: 409,
      codigo: 'REFERENCIA_EN_USO',
      mensaje: 'No se puede completar: el registro está relacionado con otros datos',
      detalles: null,
    }
  }
  return null
}

/** 404 de ruta inexistente. Se monta despues de todos los modulos. */
export function rutaNoEncontrada(req, _res, next) {
  next(new ErrorNoEncontrado(`No existe la ruta ${req.method} ${req.originalUrl}`))
}

/* eslint-disable-next-line no-unused-vars -- Express exige los cuatro parametros. */
export function manejadorErrores(error, req, res, next) {
  let estado = 500
  let codigo = 'ERROR_INTERNO'
  let mensaje = 'Ocurrió un error inesperado. Inténtalo de nuevo en unos minutos'
  let detalles = null

  if (error instanceof ZodError) {
    estado = 422
    codigo = 'DATOS_INVALIDOS'
    mensaje = 'Revisa los datos del formulario'
    detalles = detallesDeZod(error)
  } else if (error instanceof multer.MulterError) {
    const traducido =
      error.code === 'LIMIT_FILE_SIZE'
        ? new ErrorArchivoGrande()
        : new ErrorArchivoGrande('No se pudo procesar el archivo', { motivo: error.code })
    estado = traducido.estado
    codigo = traducido.codigo
    mensaje = traducido.message
    detalles = traducido.detalles
  } else if (error instanceof ErrorApp) {
    estado = error.estado
    codigo = error.codigo
    mensaje = error.message
    detalles = error.detalles
  } else {
    const prisma = desdePrisma(error)
    if (prisma) ({ estado, codigo, mensaje, detalles } = prisma)
  }

  // Un 503 de mantenimiento o un 502 de ArcGIS son situaciones previstas: se
  // anotan, pero no son fallos del servidor y no merecen traza.
  const imprevisto = !(error instanceof ErrorApp) && !(error instanceof ZodError)

  if (imprevisto) {
    logger.error(`${req.method} ${req.originalUrl} — ${error?.message ?? 'sin mensaje'}`, {
      pila: error?.stack,
      usuarioId: req.usuario?.id ?? null,
    })
  } else {
    logger.depuracion(`${req.method} ${req.originalUrl} → ${estado} ${codigo}`)
  }

  const cuerpo = { error: { codigo, mensaje, detalles } }
  /// Fuera de produccion la traza ayuda a depurar sin abrir el log del servidor.
  if (!config.esProduccion && imprevisto) cuerpo.error.traza = error?.stack

  res.status(estado).json(cuerpo)
}
