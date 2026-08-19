/**
 * Inventario de sitios: consultas a la API y las dos cosas que sí decide el
 * cliente.
 *
 * Lo que ya no está aquí es tan importante como lo que está: los veinticuatro
 * sitios que este archivo traía escritos a mano vivían al margen de la base y
 * envejecían solos. Ahora salen de `/api/sitios`, y lo único que se calcula en
 * el navegador es lo que el servidor no tiene por qué saber:
 *
 *  · El **tamaño de cada celda** del mosaico, que es una decisión de maquetación
 *    y depende de la posición en la página, no del sitio.
 *  · El **nombre en una línea**, para cuando el título va partido en la tarjeta.
 */

import api from '@/compartido/datos/api.js'

/**
 * Ritmo del mosaico, tomado del diseño: una celda grande abre, dos anchas
 * marcan el compás y el resto rellena. Se repite cada ocho celdas.
 */
const RITMO = [
  { col: 2, row: 2 },
  { col: 2, row: 1 },
  { col: 1, row: 1 },
  { col: 1, row: 1 },
  { col: 1, row: 2 },
  { col: 2, row: 1 },
  { col: 1, row: 1 },
  { col: 1, row: 1 },
]

/** Tamaño de la celda que ocupa un sitio según su posición en la página. */
export const tramoDe = (indice) => RITMO[indice % RITMO.length]

// Búsqueda tolerante a tildes, para filtrar en memoria lo ya descargado.
// El rango va escrito con escapes y no con los caracteres combinantes literales:
// pegados en el archivo se adhieren al corchete anterior y el archivo se vuelve
// ilegible en cualquier editor.
const MARCAS_DIACRITICAS = /[\u0300-\u036f]/g

export const normalizar = (s = '') =>
  s.toLowerCase().normalize('NFD').replace(MARCAS_DIACRITICAS, '').trim()

/** El mosaico parte algunos títulos en dos; el `alt` y el `title` no. */
export const nombrePlano = (sitio) => (sitio?.nombre ?? '').replace(/\n/g, ' ')

/** La opción «Todos» del filtro no viene de la base: es la ausencia de filtro. */
export const TODAS = { slug: 'todos', nombre: 'Todos' }

export const listarCategorias = (senal) =>
  api.obtener('/categorias', undefined, senal).then((r) => r.datos)

export const listarComunas = (senal) =>
  api.obtener('/sitios/comunas', undefined, senal).then((r) => r.datos)

/**
 * Listado paginado del explorador.
 * @param {{categoria?:string, comuna?:string, q?:string, accesible?:boolean,
 *          destacado?:boolean, pagina?:number, limite?:number}} filtros
 */
export const listarSitios = (filtros, senal) =>
  api.obtener(
    '/sitios',
    {
      ...filtros,
      /// «todos» es la ausencia de filtro, no una categoría de la base.
      categoria: filtros?.categoria === TODAS.slug ? undefined : filtros?.categoria,
    },
    senal,
  )

export const obtenerSitio = (slug, senal) => api.obtener(`/sitios/${slug}`, undefined, senal)

export const sitiosCercanos = (slug, radio, senal) =>
  api.obtener(`/sitios/${slug}/cercanos`, { radio }, senal).then((r) => r.datos)

export const resenasDe = (slug, pagina, senal) =>
  api.obtener(`/sitios/${slug}/resenas`, { pagina }, senal)

export const publicarResena = (slug, resena) => api.crear(`/sitios/${slug}/resenas`, resena)

/**
 * Capa de puntos del mapa.
 *
 * No admite filtros y no los necesita: cada punto son ocho campos y el
 * municipio no llega a cien sitios, así que la capa entera pesa menos que una
 * miniatura. Se descarga una vez y la vista filtra en memoria, que es lo que
 * hace que cambiar de categoría en el mapa sea instantáneo.
 *
 * Devuelve la respuesta completa, no solo `datos`: trae la `cartografia` —capa
 * base, atribución y zoom— que la vista está obligada a mostrar por la licencia
 * del IGAC.
 */
export const sitiosDelMapa = (senal) => api.obtener('/mapa/sitios', undefined, senal)
