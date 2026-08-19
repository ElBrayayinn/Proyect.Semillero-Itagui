import test from 'node:test'
import assert from 'node:assert/strict'

import { estadoApertura, abiertoEnFranja, horarioLegible, aMinutos } from '../src/shared/utils/horarios.js'
import { desdeHoraLocal } from '../src/shared/utils/fechas.js'

/** 10 de agosto de 2026 es lunes; el 9, domingo. */
const lunes = (hora) => desdeHoraLocal('2026-08-10', hora)
const domingo = (hora) => desdeHoraLocal('2026-08-09', hora)

/** Horario de museo: martes a domingo, cerrado los lunes. */
const MUSEO = [
  { dia: 1, cerrado: true },
  ...[2, 3, 4, 5, 6, 0].map((dia) => ({ dia, abre: '09:00', cierra: '17:00', cerrado: false })),
]

/** Parque abierto todos los días de 5 a. m. a 10 p. m. */
const PARQUE = [0, 1, 2, 3, 4, 5, 6].map((dia) => ({
  dia,
  abre: '05:00',
  cierra: '22:00',
  cerrado: false,
}))

test('a las diez de la mañana el parque está abierto y anuncia su cierre', () => {
  const estado = estadoApertura(PARQUE, lunes('10:00'))
  assert.equal(estado.abiertoAhora, true)
  assert.equal(estado.cierraA, '22:00')
  assert.equal(estado.mensaje, 'Abierto ahora · cierra a las 10 p. m.')
})

test('antes de la hora de apertura dice a qué hora abre hoy', () => {
  const estado = estadoApertura(PARQUE, lunes('04:30'))
  assert.equal(estado.abiertoAhora, false)
  assert.equal(estado.abreA, '05:00')
  assert.equal(estado.mensaje, 'Cerrado · abre hoy a las 5 a. m.')
})

test('después del cierre remite al día siguiente', () => {
  const estado = estadoApertura(PARQUE, lunes('23:00'))
  assert.equal(estado.abiertoAhora, false)
  assert.equal(estado.mensaje, 'Cerrado · abre mañana a las 5 a. m.')
})

test('el día de descanso remite al próximo día con horario', () => {
  // El museo cierra los lunes: quien consulte el lunes debe leer "el martes".
  const estado = estadoApertura(MUSEO, lunes('11:00'))
  assert.equal(estado.abiertoAhora, false)
  assert.equal(estado.mensaje, 'Cerrado · abre mañana a las 9 a. m.')

  // El domingo por la noche, ya cerrado, el siguiente día hábil del museo es el martes.
  const domingoTarde = estadoApertura(MUSEO, domingo('19:00'))
  assert.equal(domingoTarde.mensaje, 'Cerrado · abre el martes a las 9 a. m.')
})

test('una franja que cruza la medianoche sigue abierta de madrugada', () => {
  // Bar de la zona gastronómica: domingo de 6 p. m. a 1 a. m. del lunes.
  const bar = [{ dia: 0, abre: '18:00', cierra: '01:00', cerrado: false }]

  assert.equal(estadoApertura(bar, domingo('23:30')).abiertoAhora, true)
  const madrugada = estadoApertura(bar, lunes('00:30'))
  assert.equal(madrugada.abiertoAhora, true)
  assert.equal(madrugada.cierraA, '01:00')
  assert.equal(estadoApertura(bar, lunes('02:00')).abiertoAhora, false)
})

test('el espacio abierto las 24 horas no muestra cuenta regresiva', () => {
  const siempre = [0, 1, 2, 3, 4, 5, 6].map((dia) => ({
    dia,
    abre: '00:00',
    cierra: '23:59',
    cerrado: false,
  }))
  const estado = estadoApertura(siempre, lunes('03:00'))
  assert.equal(estado.siempreAbierto, true)
  assert.equal(estado.mensaje, 'Abierto las 24 horas')
})

test('sin horarios cargados no se inventa un estado', () => {
  // Nulo, no falso: el frontend debe poder omitir la píldora en vez de decir
  // "cerrado" de un sitio que simplemente no tiene horarios registrados.
  assert.equal(estadoApertura(null, lunes('10:00')).abiertoAhora, null)
  assert.equal(estadoApertura([], lunes('10:00')).abiertoAhora, null)
})

test('abiertoEnFranja exige que la visita completa quepa en el horario', () => {
  // Lunes cerrado, martes de 9 a 17.
  assert.equal(abiertoEnFranja(MUSEO, 2, 10 * 60, 11 * 60), true)
  assert.equal(abiertoEnFranja(MUSEO, 2, 16 * 60, 18 * 60), false)
  assert.equal(abiertoEnFranja(MUSEO, 1, 10 * 60, 11 * 60), false)
})

test('el horario legible empieza en lunes y termina en domingo', () => {
  const filas = horarioLegible(MUSEO)
  assert.equal(filas.length, 7)
  assert.equal(filas[0].nombre, 'lunes')
  assert.equal(filas[0].texto, 'Cerrado')
  assert.equal(filas[6].nombre, 'domingo')
  assert.equal(filas[1].texto, '9 a. m. a 5 p. m.')
})

test('aMinutos rechaza lo que no es una hora', () => {
  assert.equal(aMinutos('08:30'), 510)
  assert.equal(aMinutos('24:00'), 1440)
  assert.equal(aMinutos('25:00'), null)
  assert.equal(aMinutos('cerrado'), null)
  assert.equal(aMinutos(null), null)
})
