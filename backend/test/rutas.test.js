import test from 'node:test'
import assert from 'node:assert/strict'

import {
  ordenarPorCercania,
  largoDelOrden,
  matrizDeDistancias,
  LIMITE_FUERZA_BRUTA,
} from '../src/modules/rutas/rutas.orden.js'
import { llaveDeCache, aproximar, VELOCIDADES, DECIMALES_ORIGEN } from '../src/modules/rutas/rutas.service.js'

/** Cuatro puntos en fila, con los dos de en medio intercambiados a propósito. */
const EN_FILA = [
  { lat: 6.170, lng: -75.600 }, // partida
  { lat: 6.173, lng: -75.600 },
  { lat: 6.171, lng: -75.600 },
  { lat: 6.172, lng: -75.600 },
]

// --- Orden de las paradas -------------------------------------------------

test('el punto de partida nunca se mueve de la primera posición', () => {
  const { orden } = ordenarPorCercania(EN_FILA)
  assert.equal(orden[0], 0)
})

test('con pocas paradas el orden es el exacto y deshace el zigzag', () => {
  const { orden, metodo } = ordenarPorCercania(EN_FILA)

  assert.equal(metodo, 'exacto')
  /// Puntos alineados: la ruta corta los recorre de cerca a lejos.
  assert.deepEqual(orden, [0, 2, 3, 1])
})

test('el orden propuesto nunca es peor que el orden de entrada', () => {
  const matriz = matrizDeDistancias(EN_FILA)
  const original = EN_FILA.map((_, i) => i)
  const { orden, metros } = ordenarPorCercania(EN_FILA)

  assert.ok(metros <= largoDelOrden(original, matriz))
  assert.equal(metros, largoDelOrden(orden, matriz))
})

test('pasado el umbral se usa el heurístico, y sigue visitando todo una vez', () => {
  const muchos = [
    { lat: 6.170, lng: -75.600 },
    { lat: 6.185, lng: -75.612 },
    { lat: 6.172, lng: -75.602 },
    { lat: 6.183, lng: -75.610 },
    { lat: 6.174, lng: -75.604 },
    { lat: 6.181, lng: -75.608 },
    { lat: 6.176, lng: -75.606 },
  ]

  assert.ok(muchos.length > LIMITE_FUERZA_BRUTA)
  const { orden, metodo } = ordenarPorCercania(muchos)

  assert.equal(metodo, 'heuristico')
  assert.equal(orden.length, muchos.length)
  assert.equal(new Set(orden).size, muchos.length)
  assert.equal(orden[0], 0)
})

test('el 2-opt deja un recorrido sin cruces mejor que el vecino más cercano', () => {
  /// Trampa clásica del vecino más cercano: se va al punto de al lado y deja
  /// para el final el que se pasó de largo.
  const trampa = [
    { lat: 6.170, lng: -75.600 },
    { lat: 6.1705, lng: -75.600 },
    { lat: 6.180, lng: -75.600 },
    { lat: 6.171, lng: -75.600 },
    { lat: 6.179, lng: -75.600 },
    { lat: 6.172, lng: -75.600 },
    { lat: 6.178, lng: -75.600 },
  ]

  const matriz = matrizDeDistancias(trampa)
  const { orden, metros } = ordenarPorCercania(trampa)

  assert.equal(metros, largoDelOrden(orden, matriz))
  /// El recorrido ideal sube en línea; no debería pasar de ese largo.
  const ideal = largoDelOrden([0, 1, 3, 5, 6, 4, 2], matriz)
  assert.ok(metros <= ideal, `${metros} debería ser ≤ ${ideal}`)
})

test('dos paradas no tienen nada que optimizar', () => {
  const { orden, metodo } = ordenarPorCercania(EN_FILA.slice(0, 2))
  assert.deepEqual(orden, [0, 1])
  assert.equal(metodo, 'exacto')
})

// --- Llave de caché -------------------------------------------------------

const ORIGEN = { lat: 6.175012, lng: -75.605031 }
const DESTINO = { lat: 6.16362, lng: -75.60321 }

test('el origen se redondea a tres decimales, unos cien metros', () => {
  assert.equal(DECIMALES_ORIGEN, 3)
  assert.match(llaveDeCache([ORIGEN, DESTINO], 'PIE'), /^PIE\|6\.175,-75\.605\|/)
})

test('dos visitantes en la misma cuadra comparten la ruta cacheada', () => {
  const vecino = { lat: 6.175489, lng: -75.60468 }
  assert.equal(llaveDeCache([ORIGEN, DESTINO], 'PIE'), llaveDeCache([vecino, DESTINO], 'PIE'))
})

test('a un par de cuadras la llave ya es otra', () => {
  const lejos = { lat: 6.1785, lng: -75.605031 }
  assert.notEqual(llaveDeCache([ORIGEN, DESTINO], 'PIE'), llaveDeCache([lejos, DESTINO], 'PIE'))
})

test('cambiar de modo o pedir optimización cambia la llave', () => {
  const aPie = llaveDeCache([ORIGEN, DESTINO], 'PIE')
  assert.notEqual(aPie, llaveDeCache([ORIGEN, DESTINO], 'VEHICULO'))
  assert.notEqual(aPie, llaveDeCache([ORIGEN, DESTINO], 'PIE', { optimizar: true }))
})

test('el destino no se redondea tanto: dos sitios cercanos no se confunden', () => {
  const otroSitio = { lat: 6.16371, lng: -75.60321 }
  assert.notEqual(llaveDeCache([ORIGEN, DESTINO], 'PIE'), llaveDeCache([ORIGEN, otroSitio], 'PIE'))
})

// --- Degradación a línea recta --------------------------------------------

test('la ruta aproximada trae geometría, distancia y una indicación entendible', () => {
  const ruta = aproximar([ORIGEN, DESTINO], 'PIE')

  assert.equal(ruta.geometria.length, 2)
  /// La geometría va en [lng, lat], como la pinta el mapa.
  assert.deepEqual(ruta.geometria[0], [ORIGEN.lng, ORIGEN.lat])
  assert.ok(ruta.distanciaMetros > 1000 && ruta.distanciaMetros < 1500)
  assert.equal(ruta.indicaciones.length, 1)
  assert.match(ruta.indicaciones[0].texto, /a pie/)
  assert.match(ruta.indicaciones[0].texto, /línea recta/)
})

test('cada modo estima con su propia velocidad', () => {
  const aPie = aproximar([ORIGEN, DESTINO], 'PIE')
  const enBici = aproximar([ORIGEN, DESTINO], 'BICICLETA')
  const enCarro = aproximar([ORIGEN, DESTINO], 'VEHICULO')

  assert.equal(aPie.distanciaMetros, enBici.distanciaMetros)
  assert.ok(aPie.duracionSegundos > enBici.duracionSegundos)
  assert.ok(enBici.duracionSegundos > enCarro.duracionSegundos)
})

test('caminar se estima al mismo paso que el resto del portal', () => {
  /// 75 m/min es el ritmo que usan los recorridos y el planificador.
  assert.equal(Math.round(VELOCIDADES.PIE * 60), 75)
})

test('una ruta de varias paradas suma todos los tramos', () => {
  const desvio = { lat: 6.1705, lng: -75.6120 }
  const directa = aproximar([EN_FILA[0], EN_FILA[1]], 'PIE')
  const conEscala = aproximar([EN_FILA[0], desvio, EN_FILA[1]], 'PIE')

  assert.equal(conEscala.geometria.length, 3)
  /// Desviarse a una parada intermedia siempre alarga el camino.
  assert.ok(conEscala.distanciaMetros > directa.distanciaMetros)
  assert.ok(conEscala.duracionSegundos > directa.duracionSegundos)
})
