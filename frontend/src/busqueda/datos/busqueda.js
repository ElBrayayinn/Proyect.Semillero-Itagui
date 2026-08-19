/**
 * Buscador del portal.
 *
 * El filtrado no se hace en el navegador. Antes esta vista descargaba los tres
 * catálogos completos y los recorría con `includes`; con el inventario real eso
 * significa traer megabytes para descartarlos y, sobre todo, ordenar mal: el
 * servidor puntúa por coincidencia en el nombre, popularidad y reseñas, y esa
 * jerarquía no se puede reproducir aquí.
 *
 * Lo único que vive en el cliente son las búsquedas recientes, que son del
 * visitante y no tienen por qué llegar al servidor.
 */

import api from '@/compartido/datos/api.js'

export const TIPOS = [
  { valor: 'todo', texto: 'Todo', clave: null },
  { valor: 'sitio', texto: 'Sitios', clave: 'sitios' },
  { valor: 'recorrido', texto: 'Recorridos', clave: 'recorridos' },
  { valor: 'evento', texto: 'Eventos', clave: 'eventos' },
]

/** A partir de aquí se piden sugerencias: con una letra sobran resultados. */
export const MINIMO_SUGERENCIA = 2

export const buscar = ({ q, tipo, pagina }, senal) =>
  api.obtener('/buscar', { q, tipo: tipo === 'todo' ? undefined : tipo, pagina }, senal)

export const sugerencias = (q, senal) => api.obtener('/buscar/sugerencias', { q }, senal)

export const populares = (senal) => api.obtener('/buscar/populares', { limite: 6 }, senal)

// ── Búsquedas recientes ────────────────────────────────────────────────────
// Se guardan en el navegador y nunca se envían: saber qué buscó una persona
// concreta no aporta nada al portal, y la analítica de términos ya la lleva el
// servidor de forma agregada en `/buscar/populares`.

const CLAVE = 'turismo-itagui:busquedas'
const MAXIMO_RECIENTES = 6

export function recientes() {
  try {
    const crudo = localStorage.getItem(CLAVE)
    return crudo ? JSON.parse(crudo) : []
  } catch {
    /// Safari en navegación privada lanza al leer; una lista vacía es correcta.
    return []
  }
}

export function recordar(termino) {
  const limpio = (termino ?? '').trim()
  if (limpio.length < MINIMO_SUGERENCIA) return recientes()

  const lista = [limpio, ...recientes().filter((t) => t.toLowerCase() !== limpio.toLowerCase())].slice(
    0,
    MAXIMO_RECIENTES,
  )
  try {
    localStorage.setItem(CLAVE, JSON.stringify(lista))
  } catch {
    /// Sin almacenamiento la búsqueda funciona igual; solo se pierde el historial.
  }
  return lista
}

export function olvidarRecientes() {
  try {
    localStorage.removeItem(CLAVE)
  } catch {
    /// Nada que borrar si nunca se pudo escribir.
  }
  return []
}
