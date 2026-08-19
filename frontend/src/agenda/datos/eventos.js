/**
 * Agenda cultural.
 *
 * El calendario ya no viene escrito día por día: la API devuelve, junto al
 * listado, un bloque `mes` con los días que tienen programación y cuántos
 * eventos hay en cada uno. Lo único que queda por hacer en el navegador es
 * armar la cuadrícula —qué casillas van vacías al principio y al final para que
 * el mes empiece en lunes—, que es aritmética de calendario y no un dato.
 */

import api from '@/compartido/datos/api.js'

export const DIAS_SEMANA = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']

export const TODAS = { valor: 'todas', texto: 'Todo' }

/**
 * Filtros de la vista. Los valores son los del enum `CategoriaEvento`; el texto
 * en español lo sirve la API en cada evento como `categoriaTexto`, pero los
 * botones existen antes de que llegue el primer evento, así que aquí van los
 * seis rótulos en el orden del diseño.
 */
export const FILTROS = [
  TODAS,
  { valor: 'MUSICA', texto: 'Música' },
  { valor: 'FERIA', texto: 'Ferias' },
  { valor: 'DEPORTE', texto: 'Deporte' },
  { valor: 'INFANTIL', texto: 'Infantil' },
  { valor: 'CULTURAL', texto: 'Cultural' },
  { valor: 'CIUDADANO', texto: 'Ciudadano' },
]

export const listarEventos = ({ mes, anio, categoria, proximos, limite }, senal) =>
  api.obtener(
    '/eventos',
    {
      mes,
      anio,
      categoria: categoria === TODAS.valor ? undefined : categoria,
      proximos: proximos ? true : undefined,
      limite,
    },
    senal,
  )

export const obtenerEvento = (slug, senal) => api.obtener(`/eventos/${slug}`, undefined, senal)

// ── Cuadrícula del mes ─────────────────────────────────────────────────────

/// `getDay()` numera el domingo como 0; la cuadrícula empieza en lunes.
const columnaDe = (fecha) => (fecha.getDay() + 6) % 7

const DIAS_POR_SEMANA = 7

/**
 * Arma la cuadrícula del calendario a partir del bloque `mes` de la API.
 *
 * Las fechas se construyen en UTC porque `mes.dias[].fecha` es un día
 * calendario («2026-08-30»), no un instante: pasarlo por el constructor local
 * lo correría un día completo para quien esté al oeste de Greenwich, que es
 * exactamente el caso de Colombia.
 *
 * @param {{anio:number, mes:number, dias:Array<{fecha:string, total:number}>}} mes
 * @returns {Array<{dia:number, fuera:boolean, fechaISO:string|null, total:number}>}
 */
export function cuadriculaDe(mes) {
  if (!mes) return []

  const primero = new Date(Date.UTC(mes.anio, mes.mes - 1, 1))
  const diasDelMes = new Date(Date.UTC(mes.anio, mes.mes, 0)).getUTCDate()
  const conteos = new Map((mes.dias ?? []).map((d) => [d.fecha, d.total]))

  const celdas = []

  // Cola del mes anterior, para que el día 1 caiga en su columna real.
  const antes = columnaDe(primero)
  const diasPrevios = new Date(Date.UTC(mes.anio, mes.mes - 1, 0)).getUTCDate()
  for (let i = antes; i > 0; i -= 1) {
    celdas.push({ dia: diasPrevios - i + 1, fuera: true, fechaISO: null, total: 0 })
  }

  for (let dia = 1; dia <= diasDelMes; dia += 1) {
    const fechaISO = `${mes.anio}-${String(mes.mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`
    celdas.push({ dia, fuera: false, fechaISO, total: conteos.get(fechaISO) ?? 0 })
  }

  /// Se completa la última fila para que la cuadrícula no quede dentada.
  const sobran = celdas.length % DIAS_POR_SEMANA
  if (sobran) {
    for (let dia = 1; dia <= DIAS_POR_SEMANA - sobran; dia += 1) {
      celdas.push({ dia, fuera: true, fechaISO: null, total: 0 })
    }
  }

  return celdas
}

/** Mes anterior o siguiente, sin salirse del rango 1–12. */
export function mesVecino({ anio, mes }, paso) {
  const indice = mes - 1 + paso
  return { anio: anio + Math.floor(indice / 12), mes: ((indice % 12) + 12) % 12 + 1 }
}
