import test from 'node:test'
import assert from 'node:assert/strict'

import {
  calcularFechaLimite,
  estadoVencimiento,
  diaDelPlazo,
  plazoPqrs,
  PLAZO_SOLICITUD,
} from '../src/shared/utils/dias-habiles.js'
import { formatoLargo, desdeHoraLocal, diaUTC, partesLocales } from '../src/shared/utils/fechas.js'
import { componerRadicado, leerRadicado } from '../src/shared/utils/radicados.js'

/** Jueves 6 de agosto de 2026, 7 de la mañana en Bogotá. */
const RADICACION = desdeHoraLocal('2026-08-06', '07:00')

test('el plazo se guarda al final del día de vencimiento, en hora de Colombia', () => {
  // Es la diferencia entre «tienes hasta el 24» y «tienes hasta que empiece el
  // 24». Guardarlo como medianoche UTC le quitaba un día al ciudadano.
  const limite = calcularFechaLimite(RADICACION, 10)
  const local = partesLocales(limite)

  assert.equal(local.dia, 24)
  assert.equal(local.mes, 8)
  assert.equal(local.hora, 23)
  assert.equal(local.minuto, 59)
})

test('el plazo se lee el mismo día que se muestra', () => {
  const limite = calcularFechaLimite(RADICACION, 10)
  assert.equal(formatoLargo(limite), 'lunes, 24 de agosto de 2026')
})

test('diez días hábiles desde el 6 de agosto saltan dos festivos y cuatro fines de semana', () => {
  // El 7 (Batalla de Boyacá) y el 17 (Asunción) son festivos de 2026.
  const limite = calcularFechaLimite(RADICACION, 10)
  assert.equal(diaDelPlazo(limite).toISOString().slice(0, 10), '2026-08-24')
})

test('los cinco días de una solicitud de registro caen en el 14 de agosto', () => {
  const limite = calcularFechaLimite(RADICACION, PLAZO_SOLICITUD)
  assert.equal(formatoLargo(limite), 'viernes, 14 de agosto de 2026')
})

test('la hora de radicación no cambia el plazo, pero el día local sí', () => {
  // Las 11 de la noche del 5 en Bogotá son las 04:00 UTC del 6: el plazo debe
  // contarse desde el 5, que es el día en que la persona radicó.
  const nocheDelCinco = desdeHoraLocal('2026-08-05', '23:00')
  const manianaDelSeis = desdeHoraLocal('2026-08-06', '08:00')

  assert.equal(formatoLargo(calcularFechaLimite(nocheDelCinco, 5)), 'jueves, 13 de agosto de 2026')
  assert.equal(formatoLargo(calcularFechaLimite(manianaDelSeis, 5)), 'viernes, 14 de agosto de 2026')
})

test('el estado de vencimiento cuenta desde el plazo guardado', () => {
  const limite = calcularFechaLimite(RADICACION, 10)

  assert.equal(estadoVencimiento(limite, diaUTC('2026-08-06')).etiqueta, 'Vence en 10 días')
  assert.equal(estadoVencimiento(limite, diaUTC('2026-08-21')).etiqueta, 'Vence en 1 día')
  assert.equal(estadoVencimiento(limite, diaUTC('2026-08-24')).etiqueta, 'Vence hoy')
  assert.equal(estadoVencimiento(limite, diaUTC('2026-08-25')).etiqueta, 'Vencido hace 1 día hábil')
})

test('los plazos de ley salen del tipo, no de lo que escriba nadie', () => {
  assert.equal(plazoPqrs('PETICION', 'INTERES_GENERAL'), 15)
  assert.equal(plazoPqrs('PETICION', 'SOLICITUD_INFORMACION'), 10)
  assert.equal(plazoPqrs('PETICION', 'CONSULTA_ESPECIALIZADA'), 30)
  assert.equal(plazoPqrs('QUEJA', null), 10)
  assert.equal(plazoPqrs('RECLAMO', null), 10)
  assert.equal(PLAZO_SOLICITUD, 5)
})

test('las dos series de radicado son independientes y no se confunden', () => {
  assert.equal(componerRadicado('TUR', 2026, 8), 'TUR-2026-0008')
  assert.equal(componerRadicado('PQRS', 2026, 13), 'PQRS-2026-0013')

  assert.deepEqual(leerRadicado('TUR-2026-0008'), { serie: 'TUR', anio: 2026, consecutivo: 8 })
  assert.deepEqual(leerRadicado('pqrs-2026-0013'), { serie: 'PQRS', anio: 2026, consecutivo: 13 })

  assert.equal(leerRadicado('TUR-26-8'), null)
  assert.equal(leerRadicado('OTRA-2026-0001'), null)
  assert.equal(leerRadicado(''), null)
})

test('el consecutivo se rellena a cuatro cifras y crece más allá', () => {
  assert.equal(componerRadicado('TUR', 2026, 1), 'TUR-2026-0001')
  assert.equal(componerRadicado('TUR', 2026, 12345), 'TUR-2026-12345')
  assert.equal(leerRadicado('TUR-2026-12345').consecutivo, 12345)
})
