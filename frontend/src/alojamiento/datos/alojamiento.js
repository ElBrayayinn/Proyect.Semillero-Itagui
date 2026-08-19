/**
 * Dormir y comer.
 *
 * Son dos consultas contra el mismo inventario de sitios: la API expone
 * `/alojamiento` y `/gastronomia` como vistas filtradas por categoría, con los
 * atributos propios de cada una (precio y RNT en una, cocina y rango de precio
 * en la otra) bajo la clave `atributos`.
 */

import api from '@/compartido/datos/api.js'

export const TODOS = { valor: 'todos', texto: 'Todos' }

/**
 * Filtros de la vista. `accesible` y `entradaLibre` son banderas del sitio;
 * `comuna` se resuelve aparte porque la lista de comunas viene de la base.
 */
export const FILTROS = [
  TODOS,
  { valor: 'accesible', texto: 'Accesible' },
  { valor: 'destacado', texto: 'Recomendados' },
]

const parametrosDe = (filtro) => {
  if (!filtro || filtro === TODOS.valor) return {}
  return { [filtro]: true }
}

export const listarAlojamiento = (filtro, senal) =>
  api.obtener('/alojamiento', { ...parametrosDe(filtro), limite: 20 }, senal)

export const listarGastronomia = (filtro, senal) =>
  api.obtener('/gastronomia', { ...parametrosDe(filtro), limite: 8 }, senal)

/// Los precios llegan como enteros en pesos: «210000» no se muestra tal cual.
export const enPesos = (valor) =>
  Number.isFinite(valor)
    ? valor.toLocaleString('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 })
    : null
