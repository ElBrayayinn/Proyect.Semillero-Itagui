import test from 'node:test'
import assert from 'node:assert/strict'

import { calendarioFestivos, esDiaNoHabil, nombreFestivo } from '../src/shared/utils/festivos.js'
import {
  sumarDiasHabiles,
  diasHabilesEntre,
  estadoVencimiento,
  plazoPqrs,
} from '../src/shared/utils/dias-habiles.js'
import { diaUTC, desdeHoraLocal } from '../src/shared/utils/fechas.js'

/** Los 18 festivos colombianos de 2026, verificados contra el calendario oficial. */
const FESTIVOS_2026 = [
  '2026-01-01', // Año Nuevo
  '2026-01-12', // Reyes, trasladado desde el martes 6
  '2026-03-23', // San José, trasladado desde el jueves 19
  '2026-04-02', // Jueves Santo
  '2026-04-03', // Viernes Santo
  '2026-05-01', // Día del Trabajo
  '2026-05-18', // Ascensión
  '2026-06-08', // Corpus Christi
  '2026-06-15', // Sagrado Corazón
  '2026-06-29', // San Pedro y San Pablo, ya cae lunes
  '2026-07-20', // Independencia
  '2026-08-07', // Batalla de Boyacá
  '2026-08-17', // Asunción, trasladada desde el sábado 15
  '2026-10-12', // Día de la Raza, ya cae lunes
  '2026-11-02', // Todos los Santos, trasladado desde el domingo 1
  '2026-11-16', // Independencia de Cartagena, trasladada desde el miércoles 11
  '2026-12-08', // Inmaculada Concepción
  '2026-12-25', // Navidad
]

test('el calendario de 2026 tiene los 18 festivos de ley', () => {
  const calculados = calendarioFestivos(2026).map((f) => f.fecha)
  assert.deepEqual(calculados, FESTIVOS_2026)
})

test('la ley Emiliani traslada al lunes siguiente solo los festivos trasladables', () => {
  // Reyes cae martes 6 en 2026: se corre al lunes 12.
  assert.equal(nombreFestivo(diaUTC('2026-01-06')), null)
  assert.equal(nombreFestivo(diaUTC('2026-01-12')), 'Reyes Magos')
  // La Batalla de Boyacá es fija: cae viernes y ahí se queda.
  assert.equal(nombreFestivo(diaUTC('2026-08-07')), 'Batalla de Boyacá')
})

test('sábados, domingos y festivos no son hábiles', () => {
  assert.equal(esDiaNoHabil(diaUTC('2026-08-08')), true) // sábado
  assert.equal(esDiaNoHabil(diaUTC('2026-08-09')), true) // domingo
  assert.equal(esDiaNoHabil(diaUTC('2026-08-07')), true) // festivo
  assert.equal(esDiaNoHabil(diaUTC('2026-08-10')), false) // lunes ordinario
})

test('sumar días hábiles salta el fin de semana y el festivo', () => {
  // Del martes 4 de agosto, 5 días hábiles: mié 5, jue 6, (vie 7 festivo),
  // lun 10, mar 11, mié 12.
  assert.equal(
    sumarDiasHabiles(diaUTC('2026-08-04'), 5).toISOString().slice(0, 10),
    '2026-08-12',
  )
})

test('sumar cero días hábiles deja la fecha igual', () => {
  assert.equal(sumarDiasHabiles(diaUTC('2026-08-04'), 0).toISOString().slice(0, 10), '2026-08-04')
})

test('los días hábiles entre dos fechas son simétricos', () => {
  const a = diaUTC('2026-08-04')
  const b = diaUTC('2026-08-12')
  assert.equal(diasHabilesEntre(a, b), 5)
  assert.equal(diasHabilesEntre(b, a), -5)
  assert.equal(diasHabilesEntre(a, a), 0)
})

test('los plazos de PQRS siguen la tabla de la Ley 1755', () => {
  assert.equal(plazoPqrs('PETICION', 'INTERES_GENERAL'), 15)
  assert.equal(plazoPqrs('PETICION', 'SOLICITUD_INFORMACION'), 10)
  assert.equal(plazoPqrs('PETICION', 'CONSULTA_ESPECIALIZADA'), 30)
  assert.equal(plazoPqrs('QUEJA', null), 10)
  assert.equal(plazoPqrs('RECLAMO', null), 10)
  // Una petición sin subtipo se trata como de interés general.
  assert.equal(plazoPqrs('PETICION', null), 15)
})

/**
 * Un plazo tal como lo guarda el sistema: el último minuto de ese día en
 * Colombia. `estadoVencimiento` recibe siempre instantes de la base, no marcas
 * de día sueltas.
 */
const plazoQueVence = (fechaISO) => desdeHoraLocal(fechaISO, '23:59')

test('el estado de vencimiento se redacta como lo muestra el panel', () => {
  const hoy = diaUTC('2026-08-10') // lunes

  assert.equal(estadoVencimiento(plazoQueVence('2026-08-10'), hoy).etiqueta, 'Vence hoy')
  assert.equal(estadoVencimiento(plazoQueVence('2026-08-11'), hoy).etiqueta, 'Vence en 1 día')
  assert.equal(estadoVencimiento(plazoQueVence('2026-08-14'), hoy).etiqueta, 'Vence en 4 días')

  const vencido = estadoVencimiento(plazoQueVence('2026-08-06'), hoy)
  assert.equal(vencido.vencido, true)
  // Entre el jueves 6 y el lunes 10 solo hay un día hábil: el 7 es festivo y el
  // 8 y el 9 son fin de semana. Por eso no puede decir "venció hace 4 días".
  assert.equal(vencido.etiqueta, 'Vencido hace 1 día hábil')

  assert.equal(estadoVencimiento(null, hoy).etiqueta, 'Sin plazo asignado')
})

test('vence esta semana cubre los cinco días hábiles siguientes', () => {
  const hoy = diaUTC('2026-08-10')
  assert.equal(estadoVencimiento(plazoQueVence('2026-08-14'), hoy).venceEstaSemana, true)
  assert.equal(estadoVencimiento(plazoQueVence('2026-08-20'), hoy).venceEstaSemana, false)
})
