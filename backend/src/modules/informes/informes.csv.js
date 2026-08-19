/**
 * Salida en CSV.
 *
 * Va con **BOM** de UTF-8 por delante. Sin él, Excel en Windows abre el archivo
 * en la codificación del sistema y «Itagüí» se convierte en «ItagÃ¼Ã­»: quien
 * recibe la exportación no va a depurar codificaciones, va a decir que el
 * portal exporta mal.
 *
 * El separador es el punto y coma, que es lo que espera Excel con la
 * configuración regional de Colombia, donde la coma es el decimal.
 */

export const BOM = '﻿'
export const SEPARADOR = ';'

/**
 * Escapa una celda.
 *
 * Se entrecomilla si lleva separador, comillas o salto de línea, y las comillas
 * de dentro se duplican, que es como manda el RFC 4180.
 */
export function celda(valor) {
  if (valor === null || valor === undefined) return ''

  const texto = String(valor)
  if (!new RegExp(`["${SEPARADOR}\n\r]`).test(texto)) return texto
  return `"${texto.replace(/"/g, '""')}"`
}

/**
 * Arma el CSV completo.
 *
 * @param {{columnas:Array<{clave:string, titulo:string}>, filas:Array<object>}} informe
 * @returns {string}
 */
export function aCsv({ columnas, filas }) {
  const cabecera = columnas.map((c) => celda(c.titulo)).join(SEPARADOR)
  const cuerpo = filas.map((fila) => columnas.map((c) => celda(fila[c.clave])).join(SEPARADOR))

  /// Fin de línea de Windows: es donde se abren estos archivos.
  return BOM + [cabecera, ...cuerpo].join('\r\n') + '\r\n'
}

export default aCsv
