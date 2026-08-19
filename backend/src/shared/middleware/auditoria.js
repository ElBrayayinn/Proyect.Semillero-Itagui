/**
 * Red de seguridad de la auditoria.
 *
 * Los services registran lo que saben describir bien («publicó el sitio
 * Parque Ditaires», con el antes y el después). Este middleware cubre el resto:
 * cualquier escritura del panel que termine bien y que nadie haya registrado
 * deja al menos su rastro de quién, qué ruta y cuándo.
 *
 * Para evitar renglones duplicados, el service marca lo que ya anotó con
 * `res.locals.auditado = true`.
 */

import { registrar, ipDe } from '../lib/auditoria.js'

const ESCRITURAS = new Set(['POST', 'PATCH', 'PUT', 'DELETE'])

/** Deduce una acción legible de la ruta: POST /api/admin/sitios → crear. */
function accionDe(metodo, ruta) {
  if (metodo === 'DELETE') return 'eliminar'
  const ultimo = ruta.split('?')[0].split('/').filter(Boolean).pop() ?? ''
  /// Rutas con verbo propio: .../aprobar, .../responder, .../restaurar.
  if (/^[a-záéíóúñ-]+$/i.test(ultimo) && !/^\d+$/.test(ultimo)) return ultimo
  return metodo === 'POST' ? 'crear' : 'actualizar'
}

/** Entidad a partir del segmento que sigue a /api/admin. */
function entidadDe(ruta) {
  const partes = ruta.split('?')[0].split('/').filter(Boolean)
  const indice = partes.indexOf('admin')
  return partes[indice + 1] ?? partes[1] ?? 'desconocida'
}

export function auditoriaAutomatica(req, res, next) {
  if (!ESCRITURAS.has(req.method)) return next()

  res.on('finish', () => {
    if (res.statusCode >= 400) return
    if (res.locals.auditado) return
    if (!req.usuario) return

    registrar({
      usuarioId: req.usuario.id,
      accion: accionDe(req.method, req.originalUrl),
      entidad: entidadDe(req.originalUrl),
      entidadId: req.params?.id ?? null,
      cambios: null,
      ip: ipDe(req),
    })
  })

  next()
}

export default auditoriaAutomatica
