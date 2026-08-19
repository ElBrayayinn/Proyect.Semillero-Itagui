/**
 * Salida en PDF.
 *
 * Es el formato para imprimir y radicar, así que va apaisado, con el resumen
 * arriba y la tabla debajo, y con la cabecera repetida en cada página: una
 * tabla de cuatro hojas sin encabezado no se puede leer.
 *
 * Si el informe tiene más columnas de las que caben, se recortan las menos
 * importantes y el documento lo dice. Es preferible a encogerlo hasta que no
 * se lea o a partir la tabla en dos mitades que nadie sabe casar.
 */

import PDFDocument from 'pdfkit'

import config from '../../config/index.js'

const VERDE = '#009f47'
const TINTA = '#14181c'
const APAGADO = '#6b7783'
const LINEA = '#e6e6e0'
const BANDA = '#f3f5f4'

const MARGEN = 32
const ALTO_FILA = 16

/** @returns {PDFKit.PDFDocument} */
export function aPdf(informe) {
  const doc = new PDFDocument({
    size: 'LETTER',
    layout: 'landscape',
    margin: MARGEN,
    bufferPages: true,
    info: {
      Title: `${informe.titulo} · Turismo Itagüí`,
      Author: 'Alcaldía de Itagüí — Dirección de Turismo',
      Subject: informe.subtitulo,
    },
  })

  const columnas = ajustarColumnas(doc, informe.columnas)

  portada(doc, informe, columnas.length < informe.columnas.length)
  tabla(doc, informe, columnas)
  numerarPaginas(doc, informe)

  doc.end()
  return doc
}

/**
 * Deja solo las columnas que caben a lo ancho.
 *
 * Se conserva el orden de la definicion, que ya viene de mas importante a
 * menos: la primera columna es la que identifica la fila.
 */
function ajustarColumnas(doc, columnas) {
  const disponible = doc.page.width - MARGEN * 2
  const escala = 5.2
  const elegidas = []
  let usado = 0

  for (const columna of columnas) {
    const ancho = (columna.ancho ?? 18) * escala
    if (usado + ancho > disponible) break
    elegidas.push({ ...columna, px: ancho })
    usado += ancho
  }

  // Se reparte lo que sobra entre las que quedaron, para que la tabla llegue
  // al margen y no deje una franja blanca a la derecha.
  const sobra = disponible - usado
  if (elegidas.length && sobra > 0) {
    const extra = sobra / elegidas.length
    for (const columna of elegidas) columna.px += extra
  }

  return elegidas
}

function portada(doc, informe, recortada) {
  doc.rect(0, 0, doc.page.width, 74).fill(VERDE)
  doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(16).text('Turismo Itagüí', MARGEN, 22)
  doc
    .font('Helvetica')
    .fontSize(9)
    .fillColor('#e8f5ee')
    .text('Secretaría de Desarrollo Económico · Dirección de Turismo', MARGEN, 44)

  doc.fillColor(TINTA).font('Helvetica-Bold').fontSize(18).text(informe.titulo, MARGEN, 96)
  doc.font('Helvetica').fontSize(10).fillColor(APAGADO).text(informe.subtitulo, MARGEN, 120)
  doc.text(`Generado el ${informe.generadoEl} por ${informe.generadoPor}`, MARGEN, 134)

  doc.y = 158
  resumen(doc, informe)

  if (recortada) {
    doc
      .font('Helvetica-Oblique')
      .fontSize(8.5)
      .fillColor(APAGADO)
      .text(
        'Algunas columnas no caben en esta hoja. El archivo en Excel las trae todas.',
        MARGEN,
        doc.y + 6,
      )
    doc.y += 14
  }
}

function resumen(doc, informe) {
  const porFila = 4
  const ancho = (doc.page.width - MARGEN * 2) / porFila
  let y = doc.y

  informe.resumen.forEach((dato, i) => {
    const columna = i % porFila
    if (columna === 0 && i > 0) y += 34

    const x = MARGEN + ancho * columna
    doc.font('Helvetica').fontSize(8).fillColor(APAGADO).text(String(dato.etiqueta).toUpperCase(), x, y, {
      width: ancho - 8,
    })
    doc
      .font('Helvetica-Bold')
      .fontSize(13)
      .fillColor(TINTA)
      .text(String(dato.valor), x, y + 11, { width: ancho - 8 })
  })

  doc.y = y + 44
  doc.moveTo(MARGEN, doc.y).lineTo(doc.page.width - MARGEN, doc.y).strokeColor(LINEA).stroke()
  doc.y += 12
}

function cabeceraTabla(doc, columnas) {
  const y = doc.y

  doc.rect(MARGEN, y, doc.page.width - MARGEN * 2, ALTO_FILA + 4).fill(VERDE)

  let x = MARGEN
  doc.font('Helvetica-Bold').fontSize(7.5).fillColor('#ffffff')
  for (const columna of columnas) {
    doc.text(columna.titulo, x + 4, y + 6, { width: columna.px - 8, lineBreak: false })
    x += columna.px
  }

  doc.y = y + ALTO_FILA + 4
}

function tabla(doc, informe, columnas) {
  if (!informe.filas.length) {
    doc.font('Helvetica-Oblique').fontSize(10).fillColor(APAGADO)
    doc.text('No hay datos en el periodo elegido.', MARGEN, doc.y + 8)
    return
  }

  cabeceraTabla(doc, columnas)

  informe.filas.forEach((fila, indice) => {
    // Salto de página con la cabecera repetida: una tabla larga sin encabezado
    // obliga a volver a la primera hoja para saber qué es cada columna.
    if (doc.y + ALTO_FILA > doc.page.height - MARGEN - 16) {
      doc.addPage()
      doc.y = MARGEN
      cabeceraTabla(doc, columnas)
    }

    const y = doc.y
    if (indice % 2 === 1) {
      doc.rect(MARGEN, y, doc.page.width - MARGEN * 2, ALTO_FILA).fill(BANDA)
    }

    let x = MARGEN
    doc.font('Helvetica').fontSize(7.5).fillColor(TINTA)
    for (const columna of columnas) {
      const valor = fila[columna.clave]
      doc.text(valor == null ? '—' : String(valor), x + 4, y + 4, {
        width: columna.px - 8,
        lineBreak: false,
        ellipsis: true,
        align: columna.tipo === 'numero' ? 'right' : 'left',
      })
      x += columna.px
    }

    doc.y = y + ALTO_FILA
  })
}

/** Pie con paginación, escrito al final sobre todas las páginas ya creadas. */
function numerarPaginas(doc, informe) {
  const rango = doc.bufferedPageRange()

  for (let i = 0; i < rango.count; i += 1) {
    doc.switchToPage(rango.start + i)
    doc
      .font('Helvetica')
      .fontSize(7.5)
      .fillColor(APAGADO)
      .text(
        `${informe.titulo} · ${config.urlPortal} · Página ${i + 1} de ${rango.count}`,
        MARGEN,
        doc.page.height - 22,
        { width: doc.page.width - MARGEN * 2, align: 'center', lineBreak: false },
      )
  }
}

export default aPdf
