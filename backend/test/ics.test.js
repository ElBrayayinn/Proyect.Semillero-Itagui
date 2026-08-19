import test from 'node:test'
import assert from 'node:assert/strict'

import { generarIcs } from '../src/modules/eventos/eventos.ics.js'
import { desdeHoraLocal } from '../src/shared/utils/fechas.js'

const EVENTO = {
  id: 28,
  slug: 'festival-de-las-flores',
  titulo: 'Festival de las Flores',
  descripcion: '<p>Desfile de silleteros, tarima principal y feria.</p>',
  fecha: desdeHoraLocal('2026-08-30', '16:00'),
  duracionMinutos: 420,
  todoElDia: false,
  categoriaEvento: 'FERIA',
  entradaLibre: true,
  estado: 'PUBLICADO',
  requiereInscripcion: false,
  cierreDeVias: { aplica: true, tramo: 'Calle 51 entre carreras 48 y 54' },
  sitio: { nombre: 'Bulevar comercial calle 51', direccion: 'Calle 51 entre carreras 49 y 52' },
}

/** Las líneas del .ics se separan con CRLF; las plegadas empiezan por espacio. */
const lineasLogicas = (contenido) =>
  contenido.split('\r\n').reduce((acumulado, linea) => {
    if (linea.startsWith(' ')) acumulado[acumulado.length - 1] += linea.slice(1)
    else acumulado.push(linea)
    return acumulado
  }, [])

test('el calendario abre y cierra donde debe', () => {
  const { contenido, nombreArchivo } = generarIcs(EVENTO)
  const lineas = lineasLogicas(contenido)

  assert.equal(lineas[0], 'BEGIN:VCALENDAR')
  assert.equal(lineas.at(-2), 'END:VCALENDAR')
  assert.ok(lineas.includes('BEGIN:VEVENT'))
  assert.ok(lineas.includes('END:VEVENT'))
  assert.equal(nombreArchivo, 'festival-de-las-flores.ics')
})

test('todas las líneas terminan en CRLF', () => {
  const { contenido } = generarIcs(EVENTO)
  // Un \n suelto rompe el archivo en algunos clientes de calendario.
  assert.equal(/[^\r]\n/.test(contenido), false)
  assert.ok(contenido.endsWith('\r\n'))
})

test('ninguna línea supera los 75 octetos', () => {
  const { contenido } = generarIcs(EVENTO)
  for (const linea of contenido.split('\r\n')) {
    assert.ok(
      Buffer.byteLength(linea, 'utf8') <= 75,
      `línea de ${Buffer.byteLength(linea, 'utf8')} octetos: ${linea.slice(0, 40)}…`,
    )
  }
})

test('el plegado no parte una letra con tilde por la mitad', () => {
  const { contenido } = generarIcs({
    ...EVENTO,
    titulo: 'Retreta de la banda municipal en el atrio de Itagüí',
    descripcion: 'Itagüí '.repeat(40),
  })
  // Si el corte cayera dentro de un carácter multibyte aparecería U+FFFD.
  assert.equal(contenido.includes('�'), false)
  assert.ok(lineasLogicas(contenido).some((l) => l.includes('Itagüí')))
})

test('las comas y los saltos de línea van escapados', () => {
  const { contenido } = generarIcs(EVENTO)
  const lineas = lineasLogicas(contenido)
  const ubicacion = lineas.find((l) => l.startsWith('LOCATION:'))

  assert.ok(ubicacion.includes('\\,'), 'las comas deben ir escapadas')
  assert.equal(/[^\\],/.test(ubicacion), false, 'no puede quedar una coma sin escapar')
  assert.ok(lineas.find((l) => l.startsWith('DESCRIPTION:')).includes('\\n'))
})

test('la hora sale en UTC a partir de la hora de Colombia', () => {
  const { contenido } = generarIcs(EVENTO)
  const lineas = lineasLogicas(contenido)

  // Las 4 p. m. de Bogotá son las 21:00 UTC; siete horas después, las 04:00 del día siguiente.
  assert.ok(lineas.includes('DTSTART:20260830T210000Z'))
  assert.ok(lineas.includes('DTEND:20260831T040000Z'))
})

test('un evento de todo el día usa fechas sin hora', () => {
  const { contenido } = generarIcs({ ...EVENTO, todoElDia: true })
  const lineas = lineasLogicas(contenido)

  assert.ok(lineas.some((l) => l.startsWith('DTSTART;VALUE=DATE:2026083')))
  assert.ok(lineas.some((l) => l.startsWith('DTEND;VALUE=DATE:2026083')))
})

test('un evento cancelado se sincroniza como cancelado', () => {
  // Importa que viaje: así desaparece del calendario de quien ya lo había añadido.
  const { contenido } = generarIcs({ ...EVENTO, estado: 'CANCELADO' })
  assert.ok(lineasLogicas(contenido).includes('STATUS:CANCELLED'))
})

test('la descripción incluye el aviso de cierre de vías y pierde el HTML', () => {
  const { contenido } = generarIcs(EVENTO)
  const descripcion = lineasLogicas(contenido).find((l) => l.startsWith('DESCRIPTION:'))

  assert.ok(descripcion.includes('cierre de vías'))
  assert.equal(descripcion.includes('<p>'), false)
})
