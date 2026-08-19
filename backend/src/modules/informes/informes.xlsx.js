/**
 * Salida en XLSX.
 *
 * Dos hojas: «Resumen» con las cifras que se miran primero y «Datos» con la
 * tabla completa, con filtro y fila congelada para poder trabajarla. Es un
 * archivo que va a acabar en un correo y en una reunión, así que tiene que
 * abrirse listo para usar, no listo para formatear.
 */

import ExcelJS from 'exceljs'

const VERDE = 'FF009F47'
const TINTA = 'FF14181C'
const FONDO = 'FFF3F5F4'

/**
 * @param {object} informe Definición ya cargada: título, columnas, filas y resumen.
 * @returns {Promise<Buffer>}
 */
export async function aXlsx(informe) {
  const libro = new ExcelJS.Workbook()
  libro.creator = 'Turismo Itagüí'
  libro.company = 'Alcaldía de Itagüí — Dirección de Turismo'
  libro.created = new Date()

  hojaResumen(libro, informe)
  hojaDatos(libro, informe)

  return libro.xlsx.writeBuffer()
}

function hojaResumen(libro, informe) {
  const hoja = libro.addWorksheet('Resumen', {
    properties: { tabColor: { argb: VERDE } },
  })

  hoja.columns = [
    { key: 'etiqueta', width: 42 },
    { key: 'valor', width: 20 },
  ]

  const titulo = hoja.addRow([informe.titulo])
  titulo.font = { size: 16, bold: true, color: { argb: TINTA } }
  hoja.mergeCells('A1:B1')

  const subtitulo = hoja.addRow([informe.subtitulo])
  subtitulo.font = { size: 10, color: { argb: 'FF6B7783' } }
  hoja.mergeCells('A2:B2')

  hoja.addRow([])

  for (const { etiqueta, valor } of informe.resumen) {
    const fila = hoja.addRow([etiqueta, valor])
    fila.getCell(1).font = { color: { argb: TINTA } }
    fila.getCell(2).font = { bold: true, color: { argb: TINTA } }
    fila.getCell(2).alignment = { horizontal: 'right' }
  }

  hoja.addRow([])
  const pie = hoja.addRow([`Generado el ${informe.generadoEl} por ${informe.generadoPor}`])
  pie.font = { size: 9, italic: true, color: { argb: 'FF6B7783' } }
  hoja.mergeCells(`A${pie.number}:B${pie.number}`)
}

function hojaDatos(libro, informe) {
  const hoja = libro.addWorksheet('Datos', { views: [{ state: 'frozen', ySplit: 1 }] })

  hoja.columns = informe.columnas.map((columna) => ({
    header: columna.titulo,
    key: columna.clave,
    width: columna.ancho ?? 18,
  }))

  const cabecera = hoja.getRow(1)
  cabecera.font = { bold: true, color: { argb: 'FFFFFFFF' } }
  cabecera.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: VERDE } }
  cabecera.alignment = { vertical: 'middle' }
  cabecera.height = 22

  for (const fila of informe.filas) hoja.addRow(fila)

  // Filtro sobre la tabla: quien abra el archivo va a querer ordenar por
  // estado o por comuna sin tener que seleccionar el rango a mano.
  if (informe.filas.length) {
    hoja.autoFilter = {
      from: { row: 1, column: 1 },
      to: { row: informe.filas.length + 1, column: informe.columnas.length },
    }
  }

  informe.columnas.forEach((columna, i) => {
    if (columna.tipo !== 'numero') return
    hoja.getColumn(i + 1).alignment = { horizontal: 'right' }
  })

  /// Bandas para no perder el renglón en tablas largas.
  hoja.eachRow((fila, numero) => {
    if (numero > 1 && numero % 2 === 0) {
      fila.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: FONDO } }
    }
  })
}

export default aXlsx
