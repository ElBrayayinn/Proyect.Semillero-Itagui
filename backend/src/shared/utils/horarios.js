/**
 * Horarios de apertura y calculo de «abierto ahora».
 *
 * El diseno es explicito: el estado de apertura lo resuelve el servidor
 * comparando los horarios contra la hora de `America/Bogota`, y lo entrega ya
 * redactado junto con la hora de cierre o de proxima apertura. El frontend
 * pinta lo que reciba; no calcula nada.
 *
 * Forma del horario guardado en el sitio:
 *   [{dia: 0-6, abre: "08:00", cierra: "18:00", cerrado: false}]
 * con `dia` siguiendo a Date#getDay: 0 = domingo.
 */

import { diaSemanaLocal, minutosDelDiaLocal, horaTexto } from './fechas.js'

const DIAS = [
  'domingo',
  'lunes',
  'martes',
  'miércoles',
  'jueves',
  'viernes',
  'sábado',
]

/** "18:30" → 1110. Devuelve null si el texto no sirve. */
export function aMinutos(hhmm) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(hhmm ?? '').trim())
  if (!m) return null
  const horas = Number(m[1])
  const minutos = Number(m[2])
  if (horas > 24 || minutos > 59) return null
  return horas * 60 + minutos
}

/** Franja de un dia concreto, o null si ese dia esta cerrado. */
function franjaDelDia(horarios, dia) {
  const registro = (Array.isArray(horarios) ? horarios : []).find((h) => Number(h?.dia) === dia)
  if (!registro || registro.cerrado) return null

  const abre = aMinutos(registro.abre)
  const cierra = aMinutos(registro.cierra)
  if (abre === null || cierra === null) return null

  return { abre, cierra, textoAbre: registro.abre, textoCierra: registro.cierra }
}

/**
 * Estado de apertura de un sitio.
 *
 * Contempla las franjas que cruzan la medianoche (un bar que cierra a la 1:00
 * sigue abierto a las 00:30 del dia siguiente) y busca la proxima apertura
 * hasta una semana adelante.
 *
 * @param {Array|null} horarios
 * @param {Date} [ahora]
 * @returns {{abiertoAhora:boolean|null, cierraA:string|null, abreA:string|null,
 *            mensaje:string|null, siempreAbierto:boolean}}
 */
export function estadoApertura(horarios, ahora = new Date()) {
  const sinDatos = {
    abiertoAhora: null,
    cierraA: null,
    abreA: null,
    mensaje: null,
    siempreAbierto: false,
  }
  if (!Array.isArray(horarios) || horarios.length === 0) return sinDatos

  const dia = diaSemanaLocal(ahora)
  const minuto = minutosDelDiaLocal(ahora)

  // Un espacio abierto las 24 horas todos los dias no necesita cuenta regresiva.
  const abiertoSiempre =
    horarios.length >= 7 &&
    [0, 1, 2, 3, 4, 5, 6].every((d) => {
      const f = franjaDelDia(horarios, d)
      return f && f.abre === 0 && (f.cierra === 0 || f.cierra >= 1439)
    })
  if (abiertoSiempre) {
    return {
      abiertoAhora: true,
      cierraA: null,
      abreA: null,
      mensaje: 'Abierto las 24 horas',
      siempreAbierto: true,
    }
  }

  // ¿Sigue corriendo la franja de ayer, la que cruzo la medianoche?
  const ayer = franjaDelDia(horarios, (dia + 6) % 7)
  if (ayer && ayer.cierra <= ayer.abre && minuto < ayer.cierra) {
    return {
      abiertoAhora: true,
      cierraA: ayer.textoCierra,
      abreA: null,
      mensaje: `Abierto ahora · cierra a las ${horaTexto(ayer.textoCierra)}`,
      siempreAbierto: false,
    }
  }

  const hoy = franjaDelDia(horarios, dia)
  if (hoy) {
    const cierraDespues = hoy.cierra > hoy.abre ? hoy.cierra : hoy.cierra + 1440
    if (minuto >= hoy.abre && minuto < cierraDespues) {
      return {
        abiertoAhora: true,
        cierraA: hoy.textoCierra,
        abreA: null,
        mensaje: `Abierto ahora · cierra a las ${horaTexto(hoy.textoCierra)}`,
        siempreAbierto: false,
      }
    }
    if (minuto < hoy.abre) {
      return {
        abiertoAhora: false,
        cierraA: null,
        abreA: hoy.textoAbre,
        mensaje: `Cerrado · abre hoy a las ${horaTexto(hoy.textoAbre)}`,
        siempreAbierto: false,
      }
    }
  }

  // Ya cerro o hoy no abre: se busca el proximo dia con franja.
  for (let salto = 1; salto <= 7; salto += 1) {
    const siguiente = (dia + salto) % 7
    const franja = franjaDelDia(horarios, siguiente)
    if (!franja) continue

    const cuando = salto === 1 ? 'mañana' : `el ${DIAS[siguiente]}`
    return {
      abiertoAhora: false,
      cierraA: null,
      abreA: franja.textoAbre,
      mensaje: `Cerrado · abre ${cuando} a las ${horaTexto(franja.textoAbre)}`,
      siempreAbierto: false,
    }
  }

  return { ...sinDatos, abiertoAhora: false, mensaje: 'Cerrado' }
}

/**
 * ¿Esta abierto el sitio en una franja concreta de un dia? Lo usa el
 * planificador para descartar paradas que estarian cerradas a esa hora.
 *
 * @param {Array|null} horarios
 * @param {number} dia 0 = domingo.
 * @param {number} desde Minuto del dia en que llega el visitante.
 * @param {number} hasta Minuto del dia en que se va.
 */
export function abiertoEnFranja(horarios, dia, desde, hasta) {
  const franja = franjaDelDia(horarios, dia)
  if (!franja) return false
  const cierra = franja.cierra > franja.abre ? franja.cierra : franja.cierra + 1440
  return desde >= franja.abre && hasta <= cierra
}

/** Horarios listos para pintar en la ficha: un renglon por dia, en orden semanal. */
export function horarioLegible(horarios) {
  if (!Array.isArray(horarios) || horarios.length === 0) return []
  const orden = [1, 2, 3, 4, 5, 6, 0]
  return orden.map((dia) => {
    const franja = franjaDelDia(horarios, dia)
    return {
      dia,
      nombre: DIAS[dia],
      cerrado: !franja,
      abre: franja?.textoAbre ?? null,
      cierra: franja?.textoCierra ?? null,
      texto: franja
        ? `${horaTexto(franja.textoAbre)} a ${horaTexto(franja.textoCierra)}`
        : 'Cerrado',
    }
  })
}

export { DIAS as nombresDeDia }
