/**
 * «Conoce Itagüí» y la galería.
 *
 * Los textos de la historia, las cifras, los hitos, las comunas y los datos
 * útiles son contenido editorial que la Secretaría edita desde el panel: viven
 * en `contenidoPagina` y llegan por `/api/conoce` en un objeto `bloques`
 * indexado por clave, con un `orden` que dice en qué secuencia van.
 *
 * El portal respeta ese orden en vez de imponer el suyo. Si mañana la
 * Secretaría mueve las comunas antes de los hitos, la página cambia sin tocar
 * este archivo.
 */

import api from '@/compartido/datos/api.js'

export const leerConoce = (senal) => api.obtener('/conoce', undefined, senal)

export const leerPieDePagina = (senal) => api.obtener('/pie-de-pagina', undefined, senal)

export const listarFotos = ({ categoria, pagina, limite }, senal) =>
  api.obtener('/galeria', { categoria, pagina, limite }, senal)

/**
 * Envío ciudadano de fotografías. No entra a la galería al llegar: queda en
 * cola de moderación, porque el banco es de uso libre y hay que comprobar
 * antes que quien la manda tiene derecho a cederla.
 *
 * @param {{nombreAutor:string, correoAutor:string, mensaje?:string,
 *          aceptaTratamientoDatos:boolean}} datos
 * @param {File[]} fotos
 */
export function enviarAporte(datos, fotos) {
  const formulario = new FormData()
  for (const [clave, valor] of Object.entries(datos)) {
    if (valor === undefined || valor === null || valor === '') continue
    formulario.append(clave, String(valor))
  }
  for (const foto of fotos) formulario.append('fotos', foto)
  return api.enviar('/galeria/aportes', formulario)
}

/**
 * Bloques en el orden que declara el servidor, ya emparejados con su clave.
 * @param {{bloques:Record<string,object>, orden:string[]}} conoce
 * @returns {Array<{clave:string, contenido:object}>}
 */
export function bloquesOrdenados(conoce) {
  if (!conoce?.bloques) return []
  const claves = conoce.orden?.length ? conoce.orden : Object.keys(conoce.bloques)
  return claves
    .filter((clave) => conoce.bloques[clave])
    .map((clave) => ({ clave, contenido: conoce.bloques[clave] }))
}
