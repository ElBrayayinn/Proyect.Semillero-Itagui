/**
 * Estadisticas del portal.
 *
 * Lo que la Secretaria mira para decidir: cuanta gente entra, que busca, que
 * encuentra y que no. Tres reglas de fondo:
 *
 *  · **Nada identifica a nadie.** Todo sale agregado; la sesion es un
 *    identificador anonimo del navegador y solo se usa para contar visitantes
 *    distintos.
 *  · **Toda cifra viene con su comparacion.** Un «18.420 visitas» no dice nada
 *    solo; junto a «+12,4 % frente al periodo anterior» ya se puede decidir.
 *  · **Los huecos valen mas que los aciertos.** Lo que se busco y no existe es
 *    la lista de lo que le falta al inventario, y por eso tiene endpoint propio.
 */

import { exigir } from '../../shared/lib/permisos.js'
import { inicioDeHoy, sumarDias, formatoLargo, partesLocales } from '../../shared/utils/fechas.js'
import { duracionTexto } from '../../shared/utils/distancias.js'
import * as repositorio from './estadisticas.repository.js'

/** Ventanas que ofrece el panel. */
export const PERIODOS = {
  '7d': { dias: 7, texto: 'los últimos 7 días', granularidad: 'dia' },
  '30d': { dias: 30, texto: 'los últimos 30 días', granularidad: 'dia' },
  '60d': { dias: 60, texto: 'los últimos 60 días', granularidad: 'dia' },
  '12m': { dias: 365, texto: 'el último año', granularidad: 'mes' },
}

const NOMBRE_MES = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
]

/**
 * Variacion entre dos cifras.
 *
 * Se distingue «no habia nada antes» de «no cambio»: pasar de 0 a 300 no es un
 * aumento del infinito por ciento, es contenido nuevo, y decirlo asi evita un
 * `+Infinity %` en pantalla.
 */
export function variacion(actual, anterior) {
  if (!anterior) {
    return {
      porcentaje: null,
      texto: actual ? 'Sin datos del periodo anterior' : 'Sin datos',
      sube: actual > 0,
    }
  }

  const cambio = ((actual - anterior) / anterior) * 100
  const redondeado = Math.round(cambio * 10) / 10

  return {
    porcentaje: redondeado,
    texto: `${redondeado >= 0 ? '+' : '−'}${Math.abs(redondeado).toFixed(1).replace('.', ',')} %`,
    sube: redondeado >= 0,
  }
}

/** Variación en puntos porcentuales, para lo que ya es un porcentaje. */
export function variacionEnPuntos(actual, anterior) {
  const cambio = Math.round((actual - anterior) * 10) / 10
  return {
    porcentaje: cambio,
    texto: `${cambio >= 0 ? '+' : '−'}${Math.abs(cambio).toFixed(1).replace('.', ',')} pp`,
    sube: cambio >= 0,
  }
}

const contar = (filas, tipo) => Number(filas.find((f) => f.tipo === tipo)?._count.tipo ?? 0)

/** Suma de todas las vistas de ficha, agenda y recorridos. */
const totalVistas = (filas) =>
  contar(filas, 'VISTA_SITIO') + contar(filas, 'VISTA_EVENTO') + contar(filas, 'VISTA_RECORRIDO')

/**
 * Clave `AAAA-MM-DD` de lo que devuelve MySQL.
 *
 * `DATE(...)` llega al driver como un `Date`, no como texto: pasarlo por
 * `String()` da «Wed Jul 08 2026…» y ninguna clave casa, con lo que la serie
 * sale entera en ceros aunque los datos estén ahí. `DATE_FORMAT(...)`, en
 * cambio, ya llega como cadena.
 */
const claveDePeriodo = (valor) =>
  valor instanceof Date ? valor.toISOString().slice(0, 10) : String(valor)

/** Rellena los días sin actividad: un hueco en la serie no es un cero. */
function completarDias(filas, desde, hasta) {
  const porDia = new Map(filas.map((f) => [claveDePeriodo(f.periodo), Number(f.total)]))
  const serie = []

  for (let cursor = new Date(desde); cursor < hasta; cursor = sumarDias(cursor, 1)) {
    const { anio, mes, dia } = partesLocales(cursor)
    const clave = `${anio}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`
    serie.push({ periodo: clave, etiqueta: `${dia}/${mes}`, total: porDia.get(clave) ?? 0 })
  }

  return serie
}

/** Igual, pero mes a mes. */
function completarMeses(filas, desde, hasta) {
  const porMes = new Map(filas.map((f) => [claveDePeriodo(f.periodo).slice(0, 7), Number(f.total)]))
  const serie = []
  const { anio: anioFin, mes: mesFin } = partesLocales(hasta)
  let { anio, mes } = partesLocales(desde)

  while (anio < anioFin || (anio === anioFin && mes <= mesFin)) {
    const clave = `${anio}-${String(mes).padStart(2, '0')}`
    serie.push({ periodo: clave, etiqueta: NOMBRE_MES[mes - 1].slice(0, 3), total: porMes.get(clave) ?? 0 })
    mes += 1
    if (mes > 12) {
      mes = 1
      anio += 1
    }
  }

  return serie
}

/** Reparto con porcentajes ya calculados. */
function conPorcentaje(filas, campo) {
  const total = filas.reduce((suma, f) => suma + Number(f._count[campo]), 0)
  return filas.map((f) => ({
    valor: f[campo],
    total: Number(f._count[campo]),
    porcentaje: total ? Math.round((Number(f._count[campo]) / total) * 100) : 0,
  }))
}

/** Cruza un ranking de ids con los nombres de las fichas. */
async function conNombres(filas, tipo) {
  const ids = filas.map((f) => f.entidadId)
  if (!ids.length) return []

  const registros =
    tipo === 'VISTA_SITIO'
      ? await repositorio.nombresDeSitios(ids)
      : tipo === 'VISTA_EVENTO'
        ? await repositorio.nombresDeEventos(ids)
        : await repositorio.nombresDeRecorridos(ids)

  const porId = new Map(registros.map((r) => [r.id, r]))

  return filas
    .map((fila) => {
      const registro = porId.get(fila.entidadId)
      /// Una ficha borrada deja huérfano su registro de analítica: se omite en
      /// vez de pintar una fila sin nombre.
      if (!registro) return null

      const segundos = Math.round(Number(fila._avg.duracionSegundos ?? 0))
      return {
        id: registro.id,
        slug: registro.slug,
        nombre: registro.nombre ?? registro.titulo,
        categoria: registro.categoria?.nombre ?? registro.tipo ?? null,
        comuna: registro.comuna ?? null,
        vistas: Number(fila._count.entidadId),
        segundosPromedio: segundos,
        tiempoPromedio: segundos ? duracionTexto(Math.max(1, Math.round(segundos / 60))) : null,
      }
    })
    .filter(Boolean)
}

/** Ventana del periodo y la ventana inmediatamente anterior, del mismo largo. */
export function ventanas(periodo, referencia = new Date()) {
  const { dias, granularidad, texto } = PERIODOS[periodo] ?? PERIODOS['30d']
  const hasta = sumarDias(inicioDeHoy(referencia), 1)
  const desde = sumarDias(hasta, -dias)

  return {
    dias,
    granularidad,
    texto,
    desde,
    hasta,
    anterior: { desde: sumarDias(desde, -dias), hasta: desde },
  }
}

/** Tablero de estadísticas. */
export async function panel(usuario, { periodo = '30d' } = {}) {
  exigir(usuario, 'estadisticas.ver')
  const v = ventanas(periodo)

  const [
    tiposAhora,
    tiposAntes,
    sesionesAhora,
    sesionesAntes,
    serieCruda,
    dispositivos,
    procedencias,
    sitios,
    eventos,
    recorridos,
    sinResultado,
  ] = await Promise.all([
    repositorio.conteoPorTipo(v.desde, v.hasta),
    repositorio.conteoPorTipo(v.anterior.desde, v.anterior.hasta),
    repositorio.sesiones(v.desde, v.hasta),
    repositorio.sesiones(v.anterior.desde, v.anterior.hasta),
    v.granularidad === 'mes'
      ? repositorio.serieMensual('VISTA_SITIO', v.desde, v.hasta)
      : repositorio.serieDiaria('VISTA_SITIO', v.desde, v.hasta),
    repositorio.porDispositivo(v.desde, v.hasta),
    repositorio.porProcedencia(v.desde, v.hasta),
    repositorio.masVistos('VISTA_SITIO', v.desde, v.hasta),
    repositorio.masVistos('VISTA_EVENTO', v.desde, v.hasta),
    repositorio.masVistos('VISTA_RECORRIDO', v.desde, v.hasta),
    repositorio.terminos('BUSQUEDA_SIN_RESULTADO', v.desde, v.hasta, 5),
  ])

  const vistas = totalVistas(tiposAhora)
  const vistasAntes = totalVistas(tiposAntes)

  const movil = conPorcentaje(dispositivos, 'dispositivo').find((d) => d.valor === 'MOVIL')
  const movilAntes = conPorcentaje(
    await repositorio.porDispositivo(v.anterior.desde, v.anterior.hasta),
    'dispositivo',
  ).find((d) => d.valor === 'MOVIL')

  const planes = contar(tiposAhora, 'RECORRIDO_CREADO')
  const rutas = contar(tiposAhora, 'INICIO_RUTA')
  const llegadas = contar(tiposAhora, 'LLEGADA_RUTA')

  return {
    periodo,
    texto: v.texto,
    desde: v.desde,
    hasta: v.hasta,

    tarjetas: [
      {
        clave: 'vistas',
        etiqueta: 'Vistas de ficha',
        valor: vistas,
        variacion: variacion(vistas, vistasAntes),
      },
      {
        clave: 'sesiones',
        etiqueta: 'Visitantes distintos',
        valor: sesionesAhora,
        variacion: variacion(sesionesAhora, sesionesAntes),
      },
      {
        clave: 'movil',
        etiqueta: 'Sesiones desde el móvil',
        valor: movil?.porcentaje ?? 0,
        sufijo: '%',
        variacion: variacionEnPuntos(movil?.porcentaje ?? 0, movilAntes?.porcentaje ?? 0),
      },
      {
        clave: 'planes',
        etiqueta: 'Recorridos generados',
        valor: planes,
        variacion: variacion(planes, contar(tiposAntes, 'RECORRIDO_CREADO')),
      },
    ],

    serie: v.granularidad === 'mes'
      ? completarMeses(serieCruda, v.desde, v.hasta)
      : completarDias(serieCruda, v.desde, v.hasta),

    dispositivos: conPorcentaje(dispositivos, 'dispositivo'),
    procedencias: conPorcentaje(procedencias, 'procedencia'),

    masVistos: {
      sitios: await conNombres(sitios, 'VISTA_SITIO'),
      eventos: await conNombres(eventos, 'VISTA_EVENTO'),
      recorridos: await conNombres(recorridos, 'VISTA_RECORRIDO'),
    },

    rutas: {
      iniciadas: rutas,
      llegadas,
      /// Cuántas de las rutas que se piden terminan en una visita de verdad.
      tasaLlegada: rutas ? Math.round((llegadas / rutas) * 100) : null,
    },

    /// Un adelanto de los huecos; la lista completa tiene endpoint propio.
    huecos: sinResultado.map((f) => ({ termino: f.termino, total: Number(f._count.termino) })),
  }
}

/**
 * Comparativo del año en curso contra el anterior.
 *
 * Es lo que va en el informe de gestión: no interesa el dato de hoy, sino si
 * el portal se usa más que el año pasado por estas fechas.
 */
export async function comparativo(usuario) {
  exigir(usuario, 'estadisticas.ver')

  const ahora = new Date()
  const { anio } = partesLocales(ahora)
  const hasta = sumarDias(inicioDeHoy(ahora), 1)
  const desde = new Date(Date.UTC(anio, 0, 1, 5))
  const desdeAnterior = new Date(Date.UTC(anio - 1, 0, 1, 5))
  /// El mismo tramo del año pasado: enero a hoy, no el año entero.
  const hastaAnterior = new Date(hasta.getTime() - 365 * 86400000)

  const [tiposAhora, tiposAntes, sesionesAhora, sesionesAntes, serieAhora, serieAntes] =
    await Promise.all([
      repositorio.conteoPorTipo(desde, hasta),
      repositorio.conteoPorTipo(desdeAnterior, hastaAnterior),
      repositorio.sesiones(desde, hasta),
      repositorio.sesiones(desdeAnterior, hastaAnterior),
      repositorio.serieMensual('VISTA_SITIO', desde, hasta),
      repositorio.serieMensual('VISTA_SITIO', desdeAnterior, hastaAnterior),
    ])

  const mesesDe = (filas) => {
    const porMes = new Map(filas.map((f) => [claveDePeriodo(f.periodo).slice(5, 7), Number(f.total)]))
    return NOMBRE_MES.map((nombre, i) => ({
      mes: i + 1,
      etiqueta: nombre.slice(0, 3),
      total: porMes.get(String(i + 1).padStart(2, '0')) ?? 0,
    }))
  }

  const vistas = totalVistas(tiposAhora)
  const vistasAntes = totalVistas(tiposAntes)

  return {
    anio,
    anioAnterior: anio - 1,
    hasta: formatoLargo(ahora),
    /// Se compara enero-hoy contra enero-la misma fecha del año pasado: medir
    /// un año entero contra medio año diría que el portal se hundió.
    aviso: `Comparación de 1 de enero a ${formatoLargo(ahora)} en los dos años`,
    vistas: { actual: vistas, anterior: vistasAntes, variacion: variacion(vistas, vistasAntes) },
    visitantes: {
      actual: sesionesAhora,
      anterior: sesionesAntes,
      variacion: variacion(sesionesAhora, sesionesAntes),
    },
    busquedas: {
      actual: contar(tiposAhora, 'BUSQUEDA'),
      anterior: contar(tiposAntes, 'BUSQUEDA'),
      variacion: variacion(contar(tiposAhora, 'BUSQUEDA'), contar(tiposAntes, 'BUSQUEDA')),
    },
    planes: {
      actual: contar(tiposAhora, 'RECORRIDO_CREADO'),
      anterior: contar(tiposAntes, 'RECORRIDO_CREADO'),
      variacion: variacion(
        contar(tiposAhora, 'RECORRIDO_CREADO'),
        contar(tiposAntes, 'RECORRIDO_CREADO'),
      ),
    },
    serie: { actual: mesesDe(serieAhora), anterior: mesesDe(serieAntes) },
  }
}

/**
 * Lo que la gente busco y no encontro.
 *
 * Es la lista de lo que le falta al inventario. Si treinta personas buscaron
 * «piscina municipal» y no hay ficha, el hueco no es del buscador.
 */
export async function sinResultado(usuario, { periodo = '30d', limite = 30 } = {}) {
  exigir(usuario, 'estadisticas.ver')
  const v = ventanas(periodo)

  const [filas, ultimas, conResultado] = await Promise.all([
    repositorio.terminos('BUSQUEDA_SIN_RESULTADO', v.desde, v.hasta, limite),
    repositorio.ultimaBusqueda('BUSQUEDA_SIN_RESULTADO', v.desde, v.hasta),
    repositorio.terminos('BUSQUEDA', v.desde, v.hasta, 200),
  ])

  const porTermino = new Map(ultimas.map((u) => [u.termino, u.ultima]))
  const conAlgo = new Set(conResultado.map((f) => f.termino))

  return {
    periodo,
    texto: v.texto,
    datos: filas.map((fila) => ({
      termino: fila.termino,
      total: Number(fila._count.termino),
      ultimaVez: porTermino.get(fila.termino) ?? null,
      /// Si el mismo término a veces sí encuentra, el problema es de escritura
      /// —una tilde, un plural—, no de contenido que falte.
      tambienConResultado: conAlgo.has(fila.termino),
    })),
    total: filas.length,
    aviso: filas.length
      ? 'Cada término de esta lista es contenido que alguien buscó y el portal no tiene.'
      : 'Todo lo que se buscó en este periodo encontró resultados.',
  }
}

export { PERIODOS as periodos }
