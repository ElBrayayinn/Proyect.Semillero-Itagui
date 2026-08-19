import test from 'node:test'
import assert from 'node:assert/strict'

import { evaluar, TOTAL_PUNTOS, nivelDe } from '../src/modules/sitios/sitios.calidad.js'
import { verificar } from '../src/modules/eventos/eventos.prepublicacion.js'

/** Ficha completa: sirve de base y se le van quitando cosas. */
const fichaCompleta = () => ({
  entradilla: 'Un parque de veinte hectáreas con lagos, senderos y zonas deportivas abiertas todo el día.',
  descripcionLarga: `<p>${'Texto de la ficha con historia, recomendaciones y datos prácticos. '.repeat(10)}</p>`,
  imagenPortadaId: 3,
  imagenPortada: { url: '/portada.webp', textoAlternativo: 'Lagos del parque al amanecer' },
  galeria: [
    { media: { id: 1, textoAlternativo: 'Sendero principal' } },
    { media: { id: 2, textoAlternativo: 'Zona de juegos' } },
    { media: { id: 3, textoAlternativo: 'Lago sur' } },
    { media: { id: 4, textoAlternativo: 'Cancha múltiple' } },
  ],
  latitud: 6.17,
  longitud: -75.6,
  direccion: 'Calle 36 sur n.º 43-45',
  telefono: '(604) 373 76 76',
  correo: 'parques@itagui.gov.co',
  horarios: [{ dia: 1, abre: '06:00', cierra: '18:00' }],
  seoTitulo: 'Parque Ditaires',
  seoDescripcion: 'Guía del parque más grande de Itagüí: horarios, servicios y cómo llegar.',
  servicios: { accesibleEnSilla: true },
  atributos: { precioDesde: 0 },
  categoria: { slug: 'parques' },
})

test('las reglas de calidad suman exactamente 100 puntos', () => {
  assert.equal(TOTAL_PUNTOS, 100)
  assert.equal(evaluar(fichaCompleta()).puntaje, 100)
})

test('una ficha completa no tiene pendientes y se declara completa', () => {
  const calidad = evaluar(fichaCompleta())
  assert.deepEqual(calidad.faltantes, [])
  assert.equal(calidad.nivel, 'completa')
})

test('lo que falta se explica en español y ordenado por lo que más pesa', () => {
  const ficha = fichaCompleta()
  ficha.descripcionLarga = '<p>Muy corta.</p>'
  ficha.latitud = null
  ficha.longitud = null

  const calidad = evaluar(ficha)

  assert.ok(calidad.puntaje < 100)
  assert.equal(calidad.faltantes.length, 2)
  /// La descripción pesa 15 y la ubicación 12: primero la más costosa.
  assert.ok(calidad.faltantes[0].puntos >= calidad.faltantes[1].puntos)
  for (const falta of calidad.faltantes) assert.match(falta.texto, /\S/)
})

test('una ficha vacía apenas puntúa y no revienta', () => {
  const calidad = evaluar({ galeria: [], categoria: null })

  /// Solo se da por cumplida la regla de atributos, que no aplica sin categoría.
  assert.equal(calidad.puntaje, 5)
  assert.equal(calidad.nivel, nivelDe(5).nivel)
  /// No se premia la ausencia de fotos como si fuera accesibilidad.
  assert.ok(calidad.faltantes.some((f) => f.clave === 'textoAlternativo'))
})

test('las fotos sin texto alternativo cuestan puntos aunque haya galería', () => {
  const ficha = fichaCompleta()
  ficha.galeria = ficha.galeria.map((g) => ({ media: { ...g.media, textoAlternativo: null } }))
  ficha.imagenPortada = { url: '/portada.webp', textoAlternativo: null }

  const calidad = evaluar(ficha)
  assert.ok(calidad.faltantes.some((f) => f.clave === 'textoAlternativo'))
})

// --- Prepublicación de eventos --------------------------------------------

const eventoCompleto = () => ({
  titulo: 'Festival de las Flores',
  fecha: new Date('2026-08-29T15:00:00Z'),
  horaInicio: '18:00',
  todoElDia: false,
  sitioId: 4,
  descripcion: `<p>${'Programación del festival con tarima, muestra artesanal y desfile. '.repeat(4)}</p>`,
  imagenPortadaId: 7,
  imagenPortada: { textoAlternativo: 'Tarima del festival' },
  requiereInscripcion: false,
  entradaLibre: true,
  costo: null,
  organizador: 'Dirección de Turismo',
  programacion: [{ hora: '18:00', descripcion: 'Apertura' }],
  seoTitulo: 'Festival de las Flores',
  seoDescripcion: 'Fecha, hora y programación del Festival de las Flores en Itagüí.',
  aforo: 3000,
  cierreDeVias: null,
})

test('un evento completo está listo para publicarse', () => {
  const lista = verificar(eventoCompleto())
  assert.equal(lista.listo, true)
  assert.deepEqual(lista.bloqueantes, [])
  assert.equal(lista.texto, 'Todo listo para publicar')
})

test('sin hora ni marca de todo el día, el evento no se puede publicar', () => {
  const evento = { ...eventoCompleto(), horaInicio: null, todoElDia: false }
  const lista = verificar(evento)

  assert.equal(lista.listo, false)
  assert.ok(lista.bloqueantes.some((b) => b.clave === 'hora'))
})

test('marcarlo de todo el día basta como hora', () => {
  const evento = { ...eventoCompleto(), horaInicio: null, todoElDia: true }
  assert.equal(verificar(evento).listo, true)
})

test('si requiere inscripción, el enlace es obligatorio', () => {
  const evento = { ...eventoCompleto(), requiereInscripcion: true, urlInscripcion: null }
  const lista = verificar(evento)

  assert.equal(lista.listo, false)
  assert.ok(lista.bloqueantes.some((b) => b.clave === 'inscripcion'))
})

test('lo recomendable no bloquea la publicación', () => {
  const evento = { ...eventoCompleto(), organizador: null, programacion: [], seoTitulo: null }
  const lista = verificar(evento)

  assert.equal(lista.listo, true)
  assert.ok(lista.recomendaciones.length >= 3)
  assert.match(lista.texto, /Se puede publicar/)
})

test('el cierre de vías avisa antes de publicar y deja de avisar tras notificar', () => {
  const conCierre = { ...eventoCompleto(), cierreDeVias: { aplica: true, tramo: 'Calle 51' } }
  assert.match(verificar(conCierre).avisoCierreDeVias, /Movilidad/)

  const yaAvisado = {
    ...conCierre,
    cierreDeVias: { aplica: true, tramo: 'Calle 51', notificadoAMovilidad: true },
  }
  assert.equal(verificar(yaAvisado).avisoCierreDeVias, null)
})
