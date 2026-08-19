/**
 * Calendario de festivos colombianos.
 *
 * Ley 51 de 1983 ("ley Emiliani"): los festivos marcados como trasladables se
 * corren al lunes siguiente cuando no caen en lunes. Los fijos y los dos dias
 * de Semana Santa se celebran en su fecha.
 *
 * Todas las fechas se manejan como 'AAAA-MM-DD' en hora local de Colombia, sin
 * componente horario, para que el calculo no dependa de la zona del servidor.
 */

/** Festivos de fecha fija que NO se trasladan. */
const FIJOS = [
  { mes: 1, dia: 1, nombre: 'Año Nuevo' },
  { mes: 5, dia: 1, nombre: 'Día del Trabajo' },
  { mes: 7, dia: 20, nombre: 'Día de la Independencia' },
  { mes: 8, dia: 7, nombre: 'Batalla de Boyacá' },
  { mes: 12, dia: 8, nombre: 'Inmaculada Concepción' },
  { mes: 12, dia: 25, nombre: 'Navidad' },
]

/** Festivos de fecha fija que SI se trasladan al lunes siguiente. */
const TRASLADABLES = [
  { mes: 1, dia: 6, nombre: 'Reyes Magos' },
  { mes: 3, dia: 19, nombre: 'San José' },
  { mes: 6, dia: 29, nombre: 'San Pedro y San Pablo' },
  { mes: 8, dia: 15, nombre: 'Asunción de la Virgen' },
  { mes: 10, dia: 12, nombre: 'Día de la Raza' },
  { mes: 11, dia: 1, nombre: 'Todos los Santos' },
  { mes: 11, dia: 11, nombre: 'Independencia de Cartagena' },
]

/**
 * Festivos que dependen de la Pascua, expresados en dias de desplazamiento.
 * Los tres ultimos ya vienen con el traslado a lunes incorporado.
 */
const PASCUALES = [
  { offset: -3, nombre: 'Jueves Santo' },
  { offset: -2, nombre: 'Viernes Santo' },
  { offset: 43, nombre: 'Ascensión del Señor' },
  { offset: 64, nombre: 'Corpus Christi' },
  { offset: 71, nombre: 'Sagrado Corazón de Jesús' },
]

/** Domingo de Pascua por el algoritmo gregoriano anonimo. */
function domingoDePascua(anio) {
  const a = anio % 19
  const b = Math.floor(anio / 100)
  const c = anio % 100
  const d = Math.floor(b / 4)
  const e = b % 4
  const f = Math.floor((b + 8) / 25)
  const g = Math.floor((b - f + 1) / 3)
  const h = (19 * a + b - d - g + 15) % 30
  const i = Math.floor(c / 4)
  const k = c % 4
  const l = (32 + 2 * e + 2 * i - h - k) % 7
  const m = Math.floor((a + 11 * h + 22 * l) / 451)
  const mes = Math.floor((h + l - 7 * m + 114) / 31)
  const dia = ((h + l - 7 * m + 114) % 31) + 1
  return new Date(Date.UTC(anio, mes - 1, dia))
}

const aClave = (fecha) => fecha.toISOString().slice(0, 10)

/** Corre la fecha al lunes siguiente si no cae en lunes. */
function alLunesSiguiente(fecha) {
  const dia = fecha.getUTCDay() // 0 domingo … 6 sabado
  if (dia === 1) return fecha
  const faltan = (8 - dia) % 7
  return new Date(fecha.getTime() + faltan * 86400000)
}

const cache = new Map()

/**
 * Mapa 'AAAA-MM-DD' → nombre del festivo para un año.
 * @param {number} anio
 * @returns {Map<string, string>}
 */
export function festivosDelAnio(anio) {
  if (cache.has(anio)) return cache.get(anio)

  const mapa = new Map()

  for (const f of FIJOS) {
    mapa.set(aClave(new Date(Date.UTC(anio, f.mes - 1, f.dia))), f.nombre)
  }
  for (const f of TRASLADABLES) {
    const base = new Date(Date.UTC(anio, f.mes - 1, f.dia))
    mapa.set(aClave(alLunesSiguiente(base)), f.nombre)
  }
  const pascua = domingoDePascua(anio)
  for (const f of PASCUALES) {
    mapa.set(aClave(new Date(pascua.getTime() + f.offset * 86400000)), f.nombre)
  }

  cache.set(anio, mapa)
  return mapa
}

/**
 * @param {Date} fecha Fecha en UTC cuyo componente de dia ya corresponde a Colombia.
 * @returns {boolean}
 */
export function esFestivo(fecha) {
  return festivosDelAnio(fecha.getUTCFullYear()).has(aClave(fecha))
}

/** Nombre del festivo, o null si el dia es ordinario. */
export function nombreFestivo(fecha) {
  return festivosDelAnio(fecha.getUTCFullYear()).get(aClave(fecha)) ?? null
}

/** Sabado, domingo o festivo. */
export function esDiaNoHabil(fecha) {
  const dia = fecha.getUTCDay()
  return dia === 0 || dia === 6 || esFestivo(fecha)
}

/** Listado completo del año, ordenado, para exponerlo en el panel. */
export function calendarioFestivos(anio) {
  return [...festivosDelAnio(anio)]
    .map(([fecha, nombre]) => ({ fecha, nombre }))
    .sort((a, b) => a.fecha.localeCompare(b.fecha))
}
