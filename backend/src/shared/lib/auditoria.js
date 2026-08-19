/**
 * Auditoria del panel.
 *
 * «Toda accion de escritura en el panel queda registrada», dice el diseno, y
 * la vista de Configuracion expone la pestana que la consulta. Este archivo es
 * a la vez el repositorio de la bitacora y el que calcula el diff: es la unica
 * pieza transversal que escribe en su propia tabla, porque no pertenece a
 * ningun dominio y todos la usan.
 */

import prisma from './prisma.js'
import logger from './logger.js'

/** Campos que jamas se guardan en la bitacora, aunque hayan cambiado. */
const SENSIBLES = new Set([
  'hashContrasena',
  'contrasena',
  'contrasenaActual',
  'invitacionToken',
  'recuperacionToken',
  'hashToken',
])

/**
 * Diferencia entre dos versiones de un registro: solo lo que cambio.
 * @returns {{antes:object, despues:object}|null} null si no cambio nada.
 */
export function calcularCambios(antes = {}, despues = {}) {
  const dAntes = {}
  const dDespues = {}

  for (const clave of new Set([...Object.keys(antes ?? {}), ...Object.keys(despues ?? {})])) {
    if (SENSIBLES.has(clave)) continue
    const a = antes?.[clave]
    const b = despues?.[clave]
    if (JSON.stringify(a) === JSON.stringify(b)) continue
    dAntes[clave] = a ?? null
    dDespues[clave] = b ?? null
  }

  return Object.keys(dDespues).length ? { antes: dAntes, despues: dDespues } : null
}

/**
 * Registra una accion. No lanza nunca: perder una linea de bitacora no puede
 * revertir una publicacion que ya ocurrio.
 *
 * @param {{usuarioId?:number|null, accion:string, entidad:string,
 *          entidadId?:string|number|null, cambios?:object|null, ip?:string|null}} evento
 */
export async function registrar({ usuarioId = null, accion, entidad, entidadId = null, cambios = null, ip = null }) {
  try {
    await prisma.registroAuditoria.create({
      data: {
        usuarioId,
        accion,
        entidad,
        entidadId: entidadId === null ? null : String(entidadId),
        cambios: cambios ?? undefined,
        ip,
      },
    })
  } catch (error) {
    logger.error('No se pudo registrar en auditoría', {
      accion,
      entidad,
      detalle: error.message,
    })
  }
}

/**
 * Version que toma el usuario y la IP de la peticion.
 * @param {import('express').Request} req
 */
export const registrarDesde = (req, evento) =>
  registrar({ ...evento, usuarioId: req.usuario?.id ?? null, ip: ipDe(req) })

/** IP del cliente respetando el proxy de la Alcaldia. */
export function ipDe(req) {
  const reenviada = req.headers['x-forwarded-for']
  if (typeof reenviada === 'string' && reenviada.length) return reenviada.split(',')[0].trim()
  return req.ip ?? null
}
