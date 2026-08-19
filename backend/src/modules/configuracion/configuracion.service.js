/**
 * Configuracion del portal.
 *
 * Cada peticion publica necesita mirar al menos dos banderas
 * (`modoMantenimiento` y `mostrarAbiertoAhora`), asi que la tabla se cachea en
 * memoria por un minuto. Al guardar desde el panel se invalida de inmediato,
 * de modo que un cambio se ve al instante y no al minuto.
 */

import * as repositorio from './configuracion.repository.js'

const VIDA_CACHE_MS = 60 * 1000

let cache = null
let vence = 0

/** Los valores se guardan envueltos: {valor: ...}. */
const desenvolver = (fila) =>
  fila?.valor && typeof fila.valor === 'object' && 'valor' in fila.valor
    ? fila.valor.valor
    : (fila?.valor ?? null)

async function mapa() {
  if (cache && Date.now() < vence) return cache

  const filas = await repositorio.todas()
  cache = new Map(filas.map((f) => [f.clave, { ...f, desenvuelto: desenvolver(f) }]))
  vence = Date.now() + VIDA_CACHE_MS
  return cache
}

/** Borra la cache. La llama el panel al guardar. */
export function invalidar() {
  cache = null
  vence = 0
}

/**
 * Valor de una clave, con respaldo si no existe todavia.
 * @param {string} clave
 * @param {*} [porDefecto]
 */
export async function leer(clave, porDefecto = null) {
  const registro = (await mapa()).get(clave)
  return registro ? (registro.desenvuelto ?? porDefecto) : porDefecto
}

/** Igual que `leer`, pero forzando booleano. */
export async function bandera(clave, porDefecto = false) {
  const valor = await leer(clave, porDefecto)
  return valor === true || valor === 'true' || valor === 1
}

/** Estado de mantenimiento con su aviso, para el middleware. */
export async function estadoMantenimiento() {
  return {
    activo: await bandera('modoMantenimiento', false),
    aviso: await leer(
      'avisoMantenimiento',
      'Estamos actualizando el portal. Vuelve en unos minutos.',
    ),
  }
}

/**
 * Banderas y datos que el frontend necesita: solo las claves marcadas como
 * publicas, mas el tamano del inventario.
 *
 * Los totales van aqui y no en cada vista porque el portal los usa en sitios
 * dispersos —el cierre de «Conoce Itagui», el pie de pagina, los enlaces «ver
 * los N sitios»— y ninguno de ellos justifica una consulta propia.
 */
export async function configuracionPublica() {
  const [filas, totales] = await Promise.all([
    repositorio.publicas(),
    repositorio.totalesPublicados(),
  ])

  return {
    ...Object.fromEntries(filas.map((f) => [f.clave, desenvolver(f)])),
    totales,
  }
}

/** Guarda una clave y refresca la cache. */
export async function escribir(clave, valor, tipo = 'json') {
  const fila = await repositorio.guardar(clave, { valor }, tipo)
  invalidar()
  return desenvolver(fila)
}
