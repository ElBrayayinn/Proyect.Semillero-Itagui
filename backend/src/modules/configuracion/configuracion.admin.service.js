/**
 * Configuración del portal desde el panel.
 *
 * Es la palanca con la que la Secretaría apaga reseñas, cierra el registro
 * público o pone el portal en mantenimiento. Cada cambio queda auditado con su
 * valor anterior: si mañana el registro de comercios está cerrado, tiene que
 * poder saberse quién lo cerró y cuándo.
 */

import { exigir } from '../../shared/lib/permisos.js'
import { registrarDesde } from '../../shared/lib/auditoria.js'
import * as repositorio from './configuracion.repository.js'
import { escribir, invalidar } from './configuracion.service.js'
import { CLAVES } from './configuracion.admin.validators.js'

const desenvolver = (fila) =>
  fila?.valor && typeof fila.valor === 'object' && 'valor' in fila.valor
    ? fila.valor.valor
    : (fila?.valor ?? null)

/** Configuración completa, incluidas las claves que no salen al portal. */
export async function listar(usuario) {
  exigir(usuario, 'configuracion.gestionar')
  const filas = await repositorio.todas()

  return {
    datos: Object.fromEntries(filas.map((f) => [f.clave, desenvolver(f)])),
    /// El panel pinta cada control con su descripción y su tipo.
    claves: filas.map((f) => ({
      clave: f.clave,
      tipo: f.tipo,
      descripcion: f.descripcion,
      publica: f.publica,
      editable: CLAVES.includes(f.clave),
      actualizadoEl: f.fechaActualizacion,
    })),
  }
}

/** Guarda solo las claves enviadas. */
export async function guardar(usuario, cambios, req) {
  exigir(usuario, 'configuracion.gestionar')

  const filas = await repositorio.todas()
  const anteriores = Object.fromEntries(filas.map((f) => [f.clave, desenvolver(f)]))
  const tipos = Object.fromEntries(filas.map((f) => [f.clave, f.tipo]))

  const aplicados = {}
  for (const [clave, valor] of Object.entries(cambios)) {
    aplicados[clave] = await escribir(clave, valor, tipos[clave] ?? 'json')
  }

  invalidar()

  await registrarDesde(req, {
    accion: 'configurar',
    entidad: 'configuracion',
    cambios: {
      antes: Object.fromEntries(Object.keys(cambios).map((c) => [c, anteriores[c]])),
      despues: aplicados,
    },
  })

  return {
    datos: aplicados,
    mensaje: mensajeDe(cambios, anteriores),
  }
}

/**
 * Redacta la consecuencia del cambio, no el cambio.
 *
 * Quien activa el mantenimiento necesita leer que el portal deja de
 * responder, no «configuración guardada».
 */
function mensajeDe(cambios, anteriores) {
  if (cambios.modoMantenimiento === true) {
    return 'El portal quedó en mantenimiento: las rutas públicas responden 503 hasta que lo desactives'
  }
  if (cambios.modoMantenimiento === false && anteriores.modoMantenimiento) {
    return 'El portal volvió a estar disponible'
  }
  if (cambios.permitirResenas === false) {
    return 'El formulario de reseñas queda cerrado; las ya publicadas siguen viéndose'
  }
  if (cambios.registroPublicoHabilitado === false) {
    return 'El registro público de comercios queda cerrado'
  }
  if (cambios.versionInglesActiva !== undefined) {
    return cambios.versionInglesActiva
      ? 'La versión en inglés ya está publicada'
      : 'La versión en inglés dejó de publicarse'
  }
  return 'Configuración guardada'
}
