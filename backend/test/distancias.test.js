import test from 'node:test'
import assert from 'node:assert/strict'

import {
  distanciaMetros,
  distanciaTexto,
  duracionTexto,
  minutosCaminando,
  puntoDe,
  recuadro,
} from '../src/shared/utils/distancias.js'

/** Coordenadas reales, para que las pruebas midan el mundo y no la aritmética. */
const DITAIRES = { lat: 6.16362, lng: -75.60321 }
const IGLESIA = { lat: 6.18452, lng: -75.61135 }
const MEDELLIN = { lat: 6.2442, lng: -75.5812 }
const BOGOTA = { lat: 4.711, lng: -74.0721 }

test('un grado de latitud son unos 111 km', () => {
  const metros = distanciaMetros({ lat: 0, lng: 0 }, { lat: 1, lng: 0 })
  assert.ok(Math.abs(metros - 111_195) < 300, `dio ${metros} m`)
})

test('la distancia Medellín–Bogotá coincide con la real', () => {
  // En línea recta son unos 240 km; se admite medio kilómetro de holgura.
  const metros = distanciaMetros(MEDELLIN, BOGOTA)
  assert.ok(Math.abs(metros - 240_000) < 2_000, `dio ${metros} m`)
})

test('dentro de Itagüí las distancias son de barrio', () => {
  // Del Parque Ditaires al atrio de la iglesia hay algo más de dos kilómetros.
  const metros = distanciaMetros(DITAIRES, IGLESIA)
  assert.ok(metros > 2_000 && metros < 2_800, `dio ${metros} m`)
})

test('la distancia es simétrica y cero contra sí misma', () => {
  assert.equal(distanciaMetros(DITAIRES, IGLESIA), distanciaMetros(IGLESIA, DITAIRES))
  assert.equal(distanciaMetros(DITAIRES, DITAIRES), 0)
})

test('sin coordenadas no se inventa una distancia', () => {
  assert.equal(distanciaMetros(null, DITAIRES), null)
  assert.equal(distanciaMetros({ lat: 6.1 }, DITAIRES), null)
  assert.equal(puntoDe({ latitud: null, longitud: null }), null)
})

test('puntoDe convierte los Decimal de Prisma a números', () => {
  assert.deepEqual(puntoDe({ latitud: '6.16362', longitud: '-75.60321' }), DITAIRES)
})

test('los metros se dicen como los diría una persona', () => {
  assert.equal(distanciaTexto(120), '120 m')
  assert.equal(distanciaTexto(846), '850 m')
  assert.equal(distanciaTexto(1000), '1,0 km')
  assert.equal(distanciaTexto(2440), '2,4 km')
  assert.equal(distanciaTexto(null), null)
})

test('las duraciones pasan a horas cuando toca', () => {
  assert.equal(duracionTexto(45), '45 min')
  assert.equal(duracionTexto(60), '1 h')
  assert.equal(duracionTexto(95), '1 h 35 min')
  assert.equal(duracionTexto(180), '3 h')
  assert.equal(duracionTexto(null), null)
})

test('caminar 750 metros toma diez minutos', () => {
  assert.equal(minutosCaminando(750), 10)
  assert.equal(minutosCaminando(0), 0)
  assert.equal(minutosCaminando(null), null)
})

test('el recuadro cubre el radio pedido en las cuatro direcciones', () => {
  const radio = 1000
  const caja = recuadro(DITAIRES, radio)

  // Los cuatro bordes deben quedar a un kilómetro o un poco más, nunca menos:
  // si el recuadro se quedara corto, la base descartaría sitios que sí están
  // dentro del radio y «cercanos» mentiría.
  const norte = distanciaMetros(DITAIRES, { lat: caja.latMax, lng: DITAIRES.lng })
  const sur = distanciaMetros(DITAIRES, { lat: caja.latMin, lng: DITAIRES.lng })
  const este = distanciaMetros(DITAIRES, { lat: DITAIRES.lat, lng: caja.lngMax })
  const oeste = distanciaMetros(DITAIRES, { lat: DITAIRES.lat, lng: caja.lngMin })

  for (const [nombre, metros] of [['norte', norte], ['sur', sur], ['este', este], ['oeste', oeste]]) {
    assert.ok(metros >= radio, `el borde ${nombre} se quedó corto: ${metros} m`)
    assert.ok(metros < radio * 1.1, `el borde ${nombre} se pasó de largo: ${metros} m`)
  }
})
