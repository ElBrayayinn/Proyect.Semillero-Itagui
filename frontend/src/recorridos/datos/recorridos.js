/**
 * Recorridos curados.
 *
 * Los filtros no se escriben aquí: el tipo y la dificultad son enums del
 * esquema y su texto en español lo sirve la API junto a cada recorrido
 * (`tipoTexto`, `dificultadTexto`). Lo único propio del portal es el orden en
 * que se ofrecen y la opción «Todos», que es la ausencia de filtro.
 */

import api from '@/compartido/datos/api.js'

export const TODOS = { valor: 'todos', texto: 'Todos' }

/**
 * Filtros de la vista, en el orden del diseño. Los cinco primeros son tipos del
 * esquema; «Accesible» es una bandera aparte porque no es un tipo sino una
 * condición que también cumplen recorridos de otros tipos.
 */
export const FILTROS = [
  TODOS,
  { valor: 'CULTURAL', texto: 'Cultural' },
  { valor: 'GASTRONOMICO', texto: 'Gastronómico' },
  { valor: 'NATURAL', texto: 'Naturaleza' },
  { valor: 'CON_NINOS', texto: 'Con niños' },
  { valor: 'DEPORTIVO', texto: 'Deportivo' },
  { valor: 'accesible', texto: 'Accesible', esBandera: true },
]

/** Traduce el filtro elegido a los parámetros que entiende la API. */
export function parametrosDeFiltro(filtro) {
  if (!filtro || filtro === TODOS.valor) return {}
  if (filtro === 'accesible') return { accesible: true }
  return { tipo: filtro }
}

export const listarRecorridos = (filtro, senal) =>
  api.obtener('/recorridos', parametrosDeFiltro(filtro), senal)

export const obtenerRecorrido = (slug, senal) =>
  api.obtener(`/recorridos/${slug}`, undefined, senal)
