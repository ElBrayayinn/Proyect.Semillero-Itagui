/**
 * Fechas y zona horaria.
 *
 * En la base todo se guarda en UTC. Hacia afuera, el portal razona en
 * `America/Bogota`: los horarios de apertura, los plazos de ley y las fechas
 * que ve el ciudadano son horas locales.
 *
 * Colombia no aplica horario de verano, pero el desfase se calcula igual con
 * `Intl` en vez de asumir -05:00, para no romper si eso cambiara.
 */

import config from '../../config/index.js'

const ZONA = config.zonaHoraria

const formateador = new Intl.DateTimeFormat('en-CA', {
  timeZone: ZONA,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false,
})

/** Partes de una fecha vistas desde Colombia. */
export function partesLocales(fecha = new Date()) {
  const p = Object.fromEntries(
    formateador.formatToParts(fecha).map(({ type, value }) => [type, value]),
  )
  return {
    anio: Number(p.year),
    mes: Number(p.month),
    dia: Number(p.day),
    hora: Number(p.hour === '24' ? '00' : p.hour),
    minuto: Number(p.minute),
    segundo: Number(p.second),
  }
}

/** 'AAAA-MM-DD' del dia en Colombia. */
export function fechaLocalISO(fecha = new Date()) {
  const { anio, mes, dia } = partesLocales(fecha)
  return `${anio}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`
}

/** Minutos transcurridos del dia en Colombia (0–1439). */
export function minutosDelDiaLocal(fecha = new Date()) {
  const { hora, minuto } = partesLocales(fecha)
  return hora * 60 + minuto
}

/** Dia de la semana en Colombia, 0 = domingo. */
export function diaSemanaLocal(fecha = new Date()) {
  const { anio, mes, dia } = partesLocales(fecha)
  return new Date(Date.UTC(anio, mes - 1, dia)).getUTCDay()
}

/**
 * Convierte 'AAAA-MM-DD' en un Date UTC con hora cero. Es la representacion
 * que usan los calculos de dias habiles: solo interesa el dia calendario.
 */
export function diaUTC(iso) {
  const [a, m, d] = iso.split('-').map(Number)
  return new Date(Date.UTC(a, m - 1, d))
}

/** El dia de hoy en Colombia, como Date UTC a medianoche. */
export function hoyUTC(referencia = new Date()) {
  return diaUTC(fechaLocalISO(referencia))
}

/** Suma dias calendario a un Date UTC. */
export const sumarDias = (fecha, dias) => new Date(fecha.getTime() + dias * 86400000)

/**
 * 'AAAA-MM-DD' de una marca de dia UTC.
 *
 * Las marcas que produce `diaUTC` son fechas de calendario, no instantes: hay
 * que leerlas en UTC. Pasarlas por `fechaLocalISO` las correria un dia hacia
 * atras, porque la medianoche UTC son las siete de la tarde en Bogota.
 */
export const isoDeDiaUTC = (marca) => marca.toISOString().slice(0, 10)

/**
 * Interpreta 'AAAA-MM-DD' + 'HH:MM' como hora de Colombia y devuelve el
 * instante en UTC. Sirve para guardar la fecha y hora de un evento.
 */
export function desdeHoraLocal(fechaISO, hora = '00:00') {
  const [a, m, d] = fechaISO.split('-').map(Number)
  const [hh, mm] = hora.split(':').map(Number)
  // Primer intento asumiendo que la hora local coincide con UTC, y luego se
  // corrige con el desfase real que reporta Intl para ese instante.
  const tentativo = Date.UTC(a, m - 1, d, hh, mm)
  const desfase = desfaseMinutos(new Date(tentativo))
  return new Date(tentativo + desfase * 60000)
}

/**
 * Interpreta lo que llega en un formulario como fecha.
 *
 * Un `2026-08-29` a secas es un **dia del calendario**, no un instante. Si se
 * pasa por `new Date()` se lee como medianoche UTC, que en Colombia son las
 * siete de la tarde del dia anterior: un evento del 29 se guardaria como del
 * 28 y se mostraria asi al ciudadano. Aqui se toma como medianoche local.
 *
 * Lo que ya trae hora —un ISO completo— se respeta tal cual: ahi si hay un
 * instante declarado.
 *
 * @param {string|Date|number} valor
 * @returns {Date|null}
 */
export function interpretarFecha(valor) {
  if (valor instanceof Date) return valor
  if (typeof valor === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(valor.trim())) {
    return desdeHoraLocal(valor.trim(), '00:00')
  }
  const fecha = new Date(valor)
  return Number.isNaN(fecha.getTime()) ? null : fecha
}

/**
 * Instante en que empieza el dia de hoy en Colombia.
 *
 * No confundir con `hoyUTC()`: ese devuelve el dia calendario a medianoche UTC
 * y sirve para contar dias habiles, donde solo importa la fecha. Este devuelve
 * el momento real —las 05:00 UTC— y es el que hay que usar para filtrar
 * eventos, porque a las 11 de la noche del 5 de agosto en Bogota todavia no ha
 * empezado el 6.
 */
export const inicioDeHoy = (referencia = new Date()) =>
  desdeHoraLocal(fechaLocalISO(referencia), '00:00')

/**
 * Ultimo minuto, en hora de Colombia, del dia que representa una marca UTC.
 *
 * Es la forma correcta de guardar un plazo: «vence el 24 de agosto» significa
 * que se tiene hasta el final de ese dia, no hasta su medianoche inicial. Y al
 * guardarlo asi, el instante formateado en Colombia cae en el dia que dice el
 * oficio, no en el anterior.
 */
export const finDelDiaLocal = (marcaDia) => desdeHoraLocal(isoDeDiaUTC(marcaDia), '23:59')

/** Minutos que hay que sumar a una hora local para obtener UTC (Bogota: 300). */
function desfaseMinutos(instante) {
  const local = partesLocales(instante)
  const comoUTC = Date.UTC(
    local.anio,
    local.mes - 1,
    local.dia,
    local.hora,
    local.minuto,
    local.segundo,
  )
  return Math.round((instante.getTime() - comoUTC) / 60000)
}

/** Formato largo en espanol: "viernes, 8 de agosto de 2026". */
export function formatoLargo(fecha) {
  return new Intl.DateTimeFormat('es-CO', {
    timeZone: ZONA,
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(fecha)
}

/** Formato de hora en espanol: "6:00 p. m.". */
export function formatoHora(fecha) {
  return new Intl.DateTimeFormat('es-CO', {
    timeZone: ZONA,
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(fecha)
}

/** "HH:MM" (24 h) a texto en espanol, para horarios de apertura. */
export function horaTexto(hhmm) {
  if (!hhmm) return null
  const [h, m] = hhmm.split(':').map(Number)
  const sufijo = h < 12 ? 'a. m.' : 'p. m.'
  const h12 = h % 12 === 0 ? 12 : h % 12
  return m === 0 ? `${h12} ${sufijo}` : `${h12}:${String(m).padStart(2, '0')} ${sufijo}`
}

export { ZONA as zonaHoraria }
