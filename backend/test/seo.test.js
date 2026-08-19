import test from 'node:test'
import assert from 'node:assert/strict'

import { meta, migas, recortar, jsonLdSitio, jsonLdEvento, canonica } from '../src/shared/lib/seo.js'

const SITIO = {
  id: 1,
  slug: 'parque-ditaires',
  nombre: 'Parque Ditaires',
  entradilla: 'Veintiséis hectáreas de zonas verdes, piscinas y senderos.',
  direccion: 'Carrera 52 n.º 36 sur-01',
  telefono: '(604) 373 76 76',
  latitud: '6.16362',
  longitud: '-75.60321',
  entradaLibre: true,
  calificacionPromedio: '4.9',
  totalResenas: 218,
  horarios: [
    { dia: 1, abre: '05:00', cierra: '20:00', cerrado: false },
    { dia: 0, abre: null, cierra: null, cerrado: true },
  ],
}

test('el recorte no parte palabras', () => {
  const texto = 'Veintiséis hectáreas de zonas verdes en el centro de Itagüí'
  const corto = recortar(texto, 30)

  assert.ok(corto.length <= 30)
  assert.ok(corto.endsWith('…'))
  assert.equal(corto.includes('hectáre…'), false)
})

test('el recorte limpia el HTML de la descripción larga', () => {
  assert.equal(recortar('<p>Hola <strong>mundo</strong></p>', 100), 'Hola mundo')
})

test('un texto corto no se toca', () => {
  assert.equal(recortar('Parque Ditaires', 70), 'Parque Ditaires')
})

test('el título lleva la marca y la canónica es absoluta', () => {
  const datos = meta({
    titulo: 'Parque Ditaires',
    descripcion: SITIO.entradilla,
    ruta: '/sitios/parque-ditaires',
  })

  assert.equal(datos.titulo, 'Parque Ditaires · Turismo Itagüí')
  assert.ok(datos.canonica.startsWith('http'))
  assert.equal(datos.canonica, canonica('/sitios/parque-ditaires'))
  assert.equal(datos.og.titulo, 'Parque Ditaires', 'Open Graph no repite la marca')
})

test('sin traducción publicada no se anuncia una versión en inglés', () => {
  // Un hreflang que apunta a una página que no existe es peor que no tenerlo.
  const sinIngles = meta({ titulo: 'x', descripcion: 'y', ruta: '/sitios/x' })
  assert.deepEqual(
    sinIngles.hreflang.map((h) => h.idioma),
    ['es-CO', 'x-default'],
  )

  const conIngles = meta({ titulo: 'x', descripcion: 'y', ruta: '/sitios/x', traducida: true })
  assert.deepEqual(
    conIngles.hreflang.map((h) => h.idioma),
    ['es-CO', 'en', 'x-default'],
  )
  assert.ok(conIngles.hreflang[1].url.includes('/en/sitios/x'))
})

test('la tarjeta de Twitter cambia según haya imagen', () => {
  assert.equal(meta({ titulo: 'a', descripcion: 'b', ruta: '/a' }).twitter.tarjeta, 'summary')
  assert.equal(
    meta({ titulo: 'a', descripcion: 'b', ruta: '/a', imagen: '/foto.webp' }).twitter.tarjeta,
    'summary_large_image',
  )
})

test('el JSON-LD del sitio describe horario, ubicación y calificación', () => {
  const datos = jsonLdSitio(SITIO, { imagen: '/parque.webp', categoria: 'Parques' })

  assert.equal(datos['@type'], 'TouristAttraction')
  assert.equal(datos.geo.latitude, 6.16362)
  assert.equal(datos.aggregateRating.ratingValue, 4.9)
  assert.equal(datos.aggregateRating.reviewCount, 218)
  assert.equal(datos.address.addressLocality, 'Itagüí')
  // El domingo cerrado no genera franja horaria.
  assert.equal(datos.openingHoursSpecification.length, 1)
  assert.equal(datos.openingHoursSpecification[0].dayOfWeek, 'https://schema.org/Monday')
})

test('un sitio sin reseñas no declara calificación agregada', () => {
  // Declarar una calificación de cero votos es motivo de penalización en Google.
  const datos = jsonLdSitio(
    { ...SITIO, totalResenas: 0, calificacionPromedio: '0' },
    { imagen: null },
  )
  assert.equal(datos.aggregateRating, undefined)
})

test('el JSON-LD no arrastra claves nulas', () => {
  const datos = jsonLdSitio({ ...SITIO, telefono: null, horarios: null }, { imagen: null })

  assert.equal('telephone' in datos, false)
  assert.equal('image' in datos, false)
  assert.equal('openingHoursSpecification' in datos, false)
})

test('un evento cancelado lo dice en su JSON-LD', () => {
  const evento = {
    id: 3,
    slug: 'ciclovia',
    titulo: 'Ciclovía metropolitana',
    descripcion: 'Cierre de la carrera 52.',
    fecha: new Date('2026-08-09T12:00:00.000Z'),
    duracionMinutos: 240,
    estado: 'CANCELADO',
    entradaLibre: true,
  }
  const datos = jsonLdEvento(evento, { imagen: null, lugar: null })

  assert.equal(datos.eventStatus, 'https://schema.org/EventCancelled')
  assert.equal(datos.startDate, '2026-08-09T12:00:00.000Z')
  assert.equal(datos.endDate, '2026-08-09T16:00:00.000Z')
  assert.equal(datos.offers.price, 0)
})

test('las migas no pasan de cuatro niveles y la última no enlaza', () => {
  const datos = migas([
    { texto: 'Inicio', ruta: '/' },
    { texto: 'Sitios', ruta: '/sitios' },
    { texto: 'Parques', ruta: '/sitios?categoria=parques' },
    { texto: 'Parque Ditaires' },
    { texto: 'Sobra', ruta: '/sobra' },
  ])

  assert.equal(datos.itemListElement.length, 4)
  assert.equal(datos.itemListElement[3].item, undefined)
  assert.equal(datos.itemListElement[0].position, 1)
})
