/**
 * El plan en PDF, para llevarlo impreso o sin datos en el celular.
 *
 * Se escribe con la identidad del portal: verde institucional, tinta #14181c y
 * la dependencia en el pie, igual que los correos. El documento tiene que
 * servir en papel, así que no depende del color para nada: las horas y las
 * paradas se entienden en blanco y negro.
 */

import PDFDocument from 'pdfkit'

import config from '../../config/index.js'
import { horaTexto } from '../../shared/utils/fechas.js'

const VERDE = '#009f47'
const TINTA = '#14181c'
const APAGADO = '#6b7783'
const LINEA = '#e6e6e0'

const MARGEN = 48

/**
 * Arma el documento y lo devuelve como un flujo listo para responder.
 *
 * @param {object} plan El plan ya compuesto por el service.
 * @returns {PDFKit.PDFDocument}
 */
export function documentoDelPlan(plan) {
  const doc = new PDFDocument({
    size: 'LETTER',
    margin: MARGEN,
    info: {
      Title: `Mi recorrido ${plan.codigo} · Turismo Itagüí`,
      Author: 'Alcaldía de Itagüí — Dirección de Turismo',
      Subject: 'Itinerario de visita',
    },
  })

  cabecera(doc, plan)
  totales(doc, plan)
  paradas(doc, plan)
  avisos(doc, plan)
  pie(doc, plan)

  doc.end()
  return doc
}

function cabecera(doc, plan) {
  const ancho = doc.page.width - MARGEN * 2

  doc.rect(0, 0, doc.page.width, 96).fill(VERDE)
  doc
    .fillColor('#ffffff')
    .fontSize(20)
    .font('Helvetica-Bold')
    .text('Turismo Itagüí', MARGEN, 30)
  doc
    .fontSize(10)
    .font('Helvetica')
    .fillColor('#e8f5ee')
    .text('Secretaría de Desarrollo Económico · Dirección de Turismo', MARGEN, 56)

  doc.fillColor(TINTA).font('Helvetica-Bold').fontSize(22).text('Mi recorrido', MARGEN, 126)

  doc
    .font('Helvetica')
    .fontSize(11)
    .fillColor(APAGADO)
    .text(plan.fechaTexto ?? 'Sin fecha definida', MARGEN, 154, { width: ancho })

  doc
    .font('Helvetica-Bold')
    .fontSize(12)
    .fillColor(TINTA)
    .text(`Código del plan: ${plan.codigo}`, MARGEN, 172)

  doc.moveTo(MARGEN, 196).lineTo(doc.page.width - MARGEN, 196).strokeColor(LINEA).stroke()
  doc.y = 212
}

function totales(doc, plan) {
  const columnas = [
    { etiqueta: 'Paradas', valor: String(plan.totales.paradas) },
    { etiqueta: 'Duración', valor: plan.totales.duracionTexto ?? '—' },
    { etiqueta: 'A pie', valor: plan.totales.distanciaTexto ?? '—' },
    { etiqueta: 'Costo estimado', valor: plan.totales.costoTexto },
  ]

  const ancho = (doc.page.width - MARGEN * 2) / columnas.length
  const y = doc.y

  columnas.forEach((columna, i) => {
    const x = MARGEN + ancho * i
    doc.font('Helvetica').fontSize(9).fillColor(APAGADO).text(columna.etiqueta.toUpperCase(), x, y)
    doc.font('Helvetica-Bold').fontSize(15).fillColor(TINTA).text(columna.valor, x, y + 14)
  })

  doc.y = y + 46
  doc.moveTo(MARGEN, doc.y).lineTo(doc.page.width - MARGEN, doc.y).strokeColor(LINEA).stroke()
  doc.y += 20
}

function paradas(doc, plan) {
  const ancho = doc.page.width - MARGEN * 2

  for (const parada of plan.paradas) {
    // Salto de pagina antes de partir una parada por la mitad.
    if (doc.y > doc.page.height - 150) {
      doc.addPage()
      doc.y = MARGEN
    }

    const y = doc.y

    doc
      .font('Helvetica-Bold')
      .fontSize(13)
      .fillColor(VERDE)
      .text(horaTexto(parada.horaLlegada), MARGEN, y, { width: 80 })

    doc
      .font('Helvetica-Bold')
      .fontSize(13)
      .fillColor(TINTA)
      .text(`${parada.orden}. ${parada.sitio.nombre}`, MARGEN + 88, y, { width: ancho - 88 })

    const detalles = [
      parada.sitio.categoria?.nombre,
      `${parada.minutosEstancia} min`,
      parada.sitio.entradaLibre ? 'Entrada libre' : null,
      parada.sitio.accesible ? 'Accesible' : null,
    ].filter(Boolean)

    doc
      .font('Helvetica')
      .fontSize(9.5)
      .fillColor(APAGADO)
      .text(detalles.join(' · '), MARGEN + 88, doc.y + 2, { width: ancho - 88 })

    if (parada.sitio.direccion) {
      doc.text(parada.sitio.direccion, MARGEN + 88, doc.y + 1, { width: ancho - 88 })
    }

    if (parada.desdeAnterior) {
      doc
        .fillColor(APAGADO)
        .fontSize(9)
        .text(
          `Desde la parada anterior: ${parada.desdeAnterior.texto} · ${parada.desdeAnterior.minutosCaminando} min a pie`,
          MARGEN + 88,
          doc.y + 4,
          { width: ancho - 88 },
        )
    }

    doc.y += 14
  }
}

function avisos(doc, plan) {
  if (!plan.avisos?.length) return

  if (doc.y > doc.page.height - 160) {
    doc.addPage()
    doc.y = MARGEN
  }

  doc.moveTo(MARGEN, doc.y).lineTo(doc.page.width - MARGEN, doc.y).strokeColor(LINEA).stroke()
  doc.y += 16

  doc.font('Helvetica-Bold').fontSize(11).fillColor(TINTA).text('Ten en cuenta', MARGEN, doc.y)
  doc.y += 6

  for (const aviso of plan.avisos) {
    doc
      .font('Helvetica')
      .fontSize(9.5)
      .fillColor(APAGADO)
      .text(`· ${aviso.mensaje}`, MARGEN, doc.y + 4, { width: doc.page.width - MARGEN * 2 })
  }
}

/**
 * Pie del documento.
 *
 * Se ancla arriba del margen inferior con sitio para dos renglones: escribir
 * mas abajo hace que pdfkit desborde y abra una pagina en blanco, y un plan de
 * tres paradas no puede salir en dos hojas.
 */
function pie(doc, plan) {
  const y = doc.page.height - 78

  doc.moveTo(MARGEN, y - 12).lineTo(doc.page.width - MARGEN, y - 12).strokeColor(LINEA).stroke()
  doc
    .font('Helvetica')
    .fontSize(8.5)
    .fillColor(APAGADO)
    .text(
      `Plan generado en ${config.urlPortal}${plan.enlace} · Los horarios pueden cambiar: confírmalos antes de salir.`,
      MARGEN,
      y,
      { width: doc.page.width - MARGEN * 2, align: 'center', lineGap: 2 },
    )
}

export default documentoDelPlan
