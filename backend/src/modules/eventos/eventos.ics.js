/**
 * Archivo .ics del boton «Anadir al calendario».
 *
 * Se escribe a mano y no con una libreria porque el formato es corto y muy
 * estricto: lineas terminadas en CRLF, texto escapado, plegado a 75 octetos y
 * horas en UTC. Cualquier descuido y Google Calendar rechaza el archivo sin
 * decir por que.
 */

import config from '../../config/index.js'

/** Escapa segun el RFC 5545: comas, puntos y comas, barras y saltos de linea. */
const escapar = (texto) =>
  String(texto ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n')

/** Quita el HTML de la descripcion: el calendario muestra texto plano. */
const sinHtml = (texto) =>
  String(texto ?? '')
    .replace(/<\/(p|div|li|h\d)>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim()

/** 2026-08-08T23:00:00.000Z → 20260808T230000Z */
const aFechaUtc = (fecha) => fecha.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')

/** Solo el dia, para los eventos de todo el dia: 20260808 */
const aDiaUtc = (fecha) => fecha.toISOString().slice(0, 10).replace(/-/g, '')

/**
 * Pliega una linea larga a 75 octetos, continuando con un espacio.
 * Se cuenta en bytes y no en caracteres: «Itagüí» ocupa mas de lo que mide.
 */
function plegar(linea) {
  const bytes = Buffer.from(linea, 'utf8')
  if (bytes.length <= 75) return linea

  const partes = []
  let inicio = 0
  let limite = 75
  while (inicio < bytes.length) {
    let fin = Math.min(inicio + limite, bytes.length)
    // No se parte un caracter multibyte por la mitad.
    while (fin < bytes.length && (bytes[fin] & 0xc0) === 0x80) fin -= 1
    partes.push(bytes.subarray(inicio, fin).toString('utf8'))
    inicio = fin
    limite = 74
  }
  return partes.join('\r\n ')
}

/**
 * Genera el contenido del .ics de un evento.
 *
 * @param {object} evento Evento con su sitio incluido.
 * @returns {{contenido:string, nombreArchivo:string}}
 */
export function generarIcs(evento) {
  const inicio = evento.fecha
  const fin = new Date(inicio.getTime() + (evento.duracionMinutos ?? 120) * 60000)

  const lugar = evento.sitio
    ? [evento.sitio.nombre, evento.sitio.direccion, 'Itagüí, Antioquia'].filter(Boolean).join(', ')
    : [evento.lugarTexto, evento.direccionTexto, 'Itagüí, Antioquia'].filter(Boolean).join(', ')

  const url = `${config.urlPortal}/agenda/${evento.slug}`
  const descripcion = [
    sinHtml(evento.descripcion),
    evento.entradaLibre ? 'Entrada libre.' : null,
    evento.requiereInscripcion ? `Requiere inscripción: ${evento.urlInscripcion ?? url}` : null,
    evento.cierreDeVias?.aplica ? `Aviso: cierre de vías en ${evento.cierreDeVias.tramo}.` : null,
    `Más información: ${url}`,
  ]
    .filter(Boolean)
    .join('\n\n')

  const lineas = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Alcaldía de Itagüí//Turismo Itagüí//ES',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:evento-${evento.id}@turismo.itagui.gov.co`,
    `DTSTAMP:${aFechaUtc(new Date())}`,
    evento.todoElDia
      ? `DTSTART;VALUE=DATE:${aDiaUtc(inicio)}`
      : `DTSTART:${aFechaUtc(inicio)}`,
    evento.todoElDia
      ? `DTEND;VALUE=DATE:${aDiaUtc(new Date(inicio.getTime() + 86400000))}`
      : `DTEND:${aFechaUtc(fin)}`,
    `SUMMARY:${escapar(evento.titulo)}`,
    `DESCRIPTION:${escapar(descripcion)}`,
    `LOCATION:${escapar(lugar)}`,
    `URL:${escapar(url)}`,
    `CATEGORIES:${escapar(evento.categoriaEvento)}`,
    /// Un evento cancelado tambien se sincroniza: asi desaparece del calendario.
    `STATUS:${evento.estado === 'CANCELADO' ? 'CANCELLED' : 'CONFIRMED'}`,
    'TRANSP:OPAQUE',
    'BEGIN:VALARM',
    'TRIGGER:-PT2H',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapar(evento.titulo)}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ]

  return {
    contenido: `${lineas.map(plegar).join('\r\n')}\r\n`,
    nombreArchivo: `${evento.slug}.ics`,
  }
}

export default generarIcs
