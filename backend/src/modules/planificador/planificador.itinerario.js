/**
 * Armado del itinerario.
 *
 * Es el paso 6.4 del diseno, y esta aqui como funcion pura —entran candidatos y
 * una matriz de tiempos, sale un plan— para que se pueda probar sin base de
 * datos y sin ArcGIS.
 *
 * El orden de los pasos importa:
 *
 *   1. se descartan los candidatos que no sirven (accesibilidad, cierre),
 *   2. se ordenan por cercania,
 *   3. se recorta lo que no cabe en el tiempo disponible,
 *   4. se insertan las paradas de comida en su franja,
 *   5. se asignan horas sumando caminata y estancia,
 *   6. se revisan choques con horarios y eventos, y se ajusta,
 *   7. se estima el costo.
 *
 * Los avisos se redactan en español y explican el porqué: un plan que cambia
 * una hora sin decir por qué parece un error del sistema.
 */

import { ordenarPorCercania } from '../rutas/rutas.orden.js'
import { distanciaMetros, distanciaTexto, duracionTexto } from '../../shared/utils/distancias.js'
import { aMinutos } from '../../shared/utils/horarios.js'
import { horaTexto } from '../../shared/utils/fechas.js'

/** Metros a partir de los cuales una caminata deja de ser agradable. */
export const CAMINATA_LARGA = 800

/** Minutos de estancia por defecto, según el tipo de sitio. */
export const ESTANCIA_POR_CATEGORIA = {
  parques: 60,
  patrimonio: 30,
  cultura: 60,
  naturaleza: 90,
  compras: 45,
  deporte: 60,
  gastronomia: 60,
  alojamiento: 30,
}
export const ESTANCIA_POR_DEFECTO = 45

/** Franjas en las que tiene sentido comer y tomar café. */
export const FRANJAS_COMIDA = [
  { clave: 'almuerzo', desde: 12 * 60, hasta: 14 * 60, minutos: 60, texto: 'almuerzo' },
  { clave: 'cafe', desde: 15 * 60 + 30, hasta: 17 * 60, minutos: 30, texto: 'café' },
]

/** Costo de referencia de una comida según el rango de precio de la ficha. */
export const COSTO_POR_RANGO = { $: 18_000, $$: 35_000, $$$: 60_000 }
export const COSTO_COMIDA_POR_DEFECTO = 25_000

const minutosATexto = (minutos) => {
  const total = ((Math.round(minutos) % 1440) + 1440) % 1440
  const hh = String(Math.floor(total / 60)).padStart(2, '0')
  const mm = String(total % 60).padStart(2, '0')
  return horaTexto(`${hh}:${mm}`)
}

const enHHMM = (minutos) => {
  const total = ((Math.round(minutos) % 1440) + 1440) % 1440
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`
}

/** Minutos que el visitante se queda en un sitio. */
export function estanciaDe(sitio) {
  return (
    sitio.duracionSugerida ??
    ESTANCIA_POR_CATEGORIA[sitio.categoria?.slug] ??
    ESTANCIA_POR_DEFECTO
  )
}

/** Franja de apertura del día, o null si ese día está cerrado. */
function franjaDelDia(sitio, dia) {
  const franja = (sitio.horarios ?? []).find((h) => Number(h.dia) === dia && !h.cerrado)
  if (!franja?.abre || !franja?.cierra) return null

  const abre = aMinutos(franja.abre)
  const cierra = aMinutos(franja.cierra)
  return { abre, cierra: cierra > abre ? cierra : cierra + 1440 }
}

/** Costo mínimo de entrar: la tarifa más barata, o cero si la entrada es libre. */
export function costoDe(sitio) {
  if (sitio.entradaLibre) return 0
  const tarifas = (sitio.tarifas ?? []).map((t) => Number(t.valor)).filter(Number.isFinite)
  if (!tarifas.length) return 0
  return Math.min(...tarifas)
}

const esComida = (sitio) => sitio.categoria?.slug === 'gastronomia'

/** Costo de referencia de comer en un sitio. */
function costoDeComida(sitio) {
  return COSTO_POR_RANGO[sitio.atributos?.rangoPrecio] ?? COSTO_COMIDA_POR_DEFECTO
}

/**
 * Descarta candidatos que no encajan con lo que se pidió.
 *
 * Los descartes se cuentan por motivo: si al final el plan sale corto, hay que
 * poder decir por qué en vez de dejar al visitante con tres paradas y ninguna
 * explicación.
 */
export function filtrarCandidatos(candidatos, { dia, desde, hasta, soloAccesibles }) {
  const descartados = { accesibilidad: 0, cerrado: 0, sinUbicacion: 0 }
  const validos = []

  for (const sitio of candidatos) {
    if (sitio.latitud == null || sitio.longitud == null) {
      descartados.sinUbicacion += 1
      continue
    }
    if (soloAccesibles && !sitio.servicios?.accesibleEnSilla) {
      descartados.accesibilidad += 1
      continue
    }

    // Hay que distinguir dos cosas que se parecen:
    //
    //   · la ficha **no tiene horarios cargados**: esta incompleta, no cerrada.
    //     No se descarta; ya se avisara al asignar la hora.
    //   · la ficha **tiene horarios y ese dia no abre**: esta cerrada de verdad,
    //     y mandar alli al visitante seria mandarlo a una puerta con reja.
    const tieneHorarios = Array.isArray(sitio.horarios) && sitio.horarios.length > 0
    const franja = franjaDelDia(sitio, dia)

    if (tieneHorarios && !franja) {
      descartados.cerrado += 1
      continue
    }
    if (franja && (franja.cierra <= desde || franja.abre >= hasta)) {
      descartados.cerrado += 1
      continue
    }

    validos.push(sitio)
  }

  return { validos, descartados }
}

/**
 * Elige la parada de comida mas cercana a donde estara el visitante.
 *
 * Se prefiere lo cercano y no lo mejor calificado: caminar quince minutos para
 * almorzar rompe el plan, y el planificador ya lleva sitios buenos dentro.
 *
 * Se descartan los sitios que ya estan en el plan —no solo los que ya se
 * usaron para comer—: si «gastronomia» estaba entre los intereses, el mismo
 * restaurante puede venir por los dos caminos y saldria dos veces seguidas.
 */
function comidaMasCercana(comidas, referencia, usados) {
  const libres = comidas.filter((c) => !usados.has(c.id))
  if (!libres.length || !referencia) return libres[0] ?? null

  return libres.reduce((mejor, actual) => {
    const dActual = distanciaMetros(referencia, punto(actual)) ?? Infinity
    const dMejor = distanciaMetros(referencia, punto(mejor)) ?? Infinity
    return dActual < dMejor ? actual : mejor
  })
}

const punto = (sitio) => ({ lat: Number(sitio.latitud), lng: Number(sitio.longitud) })

/**
 * Arma el itinerario.
 *
 * @param {object} entrada
 * @param {Array} entrada.candidatos Sitios que encajan con los intereses.
 * @param {Array} entrada.comidas Sitios de gastronomía, para las paradas de comer.
 * @param {Array} entrada.eventos Eventos del día en esos sitios: `{sitioId, titulo, horaInicio, duracionMinutos}`.
 * @param {number} entrada.dia Día de la semana de la visita, 0 = domingo.
 * @param {number} entrada.inicioMinutos Hora a la que arranca el paseo.
 * @param {number} entrada.duracionMinutos Tiempo disponible.
 * @param {{soloAccesibles?:boolean, evitarCaminatasLargas?:boolean, incluirComida?:boolean}} entrada.preferencias
 * @param {(desde:object|null, hasta:object)=>{duracionSegundos:number, distanciaMetros:number}} entrada.tramo
 *   Tiempo y distancia entre dos sitios. `desde` es null en la primera parada,
 *   donde el trayecto sale de donde esté el visitante.
 * @param {{lat:number,lng:number}|null} [entrada.origen] Dónde arranca el visitante.
 */
export function armar({
  candidatos,
  comidas = [],
  eventos = [],
  dia,
  inicioMinutos,
  duracionMinutos,
  preferencias = {},
  tramo,
  origen = null,
}) {
  const fin = inicioMinutos + duracionMinutos
  const avisos = []

  const { validos, descartados } = filtrarCandidatos(candidatos, {
    dia,
    desde: inicioMinutos,
    hasta: fin,
    soloAccesibles: preferencias.soloAccesibles,
  })

  if (descartados.accesibilidad) {
    avisos.push({
      tipo: 'aviso',
      mensaje: `Dejamos fuera ${descartados.accesibilidad} sitio(s) que no tienen acceso en silla de ruedas.`,
    })
  }
  if (descartados.cerrado) {
    avisos.push({
      tipo: 'cierre',
      mensaje: `Dejamos fuera ${descartados.cerrado} sitio(s) que ese día están cerrados a esa hora.`,
    })
  }

  if (!validos.length) {
    return {
      paradas: [],
      avisos: [
        ...avisos,
        {
          tipo: 'aviso',
          mensaje: 'No encontramos sitios que encajen con lo que pediste. Prueba con otros intereses o con otra fecha.',
        },
      ],
      totalMinutos: 0,
      distanciaMetros: 0,
      costoEstimado: 0,
    }
  }

  // --- Orden ---------------------------------------------------------------
  // El punto de partida ancla el recorrido. Sin ubicacion del visitante se
  // arranca en el primer candidato, que es el mas destacado del listado.
  const puntos = validos.map(punto)
  const conOrigen = origen ? [origen, ...puntos] : puntos
  const { orden } = ordenarPorCercania(conOrigen)

  const secuencia = origen
    ? orden.filter((i) => i > 0).map((i) => validos[i - 1])
    : orden.map((i) => validos[i])

  // --- Recorrido con horas -------------------------------------------------
  const paradas = []
  let reloj = inicioMinutos
  let metros = 0
  let costo = 0
  let anterior = null
  /// Ids de todo lo que ya esta en el plan, venga de donde venga.
  const usados = new Set()
  let saltadasPorCaminata = 0

  const estanciaComida = (sitio) =>
    FRANJAS_COMIDA.find((f) => f.clave === sitio.__franja)?.minutos ?? 60

  /**
   * Anade una parada si cabe.
   *
   * Devuelve por que no se pudo, y no solo que no se pudo: «lejos» significa
   * que desde *esta* parada queda a trasmano, pero quiza no desde la
   * siguiente, asi que el sitio vuelve a la cola en vez de perderse.
   *
   * @returns {'ok'|'lejos'|'sin-tiempo'|'cerrado'|'repetido'}
   */
  const agregar = (sitio, { esParadaDeComida = false } = {}) => {
    /// Un restaurante puede llegar por dos caminos —como interés y como parada
    /// de comida—: se pone una sola vez.
    if (usados.has(sitio.id)) return 'repetido'

    const viaje = tramo(anterior, sitio) ?? { duracionSegundos: 0, distanciaMetros: 0 }
    const caminata = Math.round(viaje.duracionSegundos / 60)

    if (preferencias.evitarCaminatasLargas && anterior && viaje.distanciaMetros > CAMINATA_LARGA) {
      return 'lejos'
    }

    let llegada = reloj + caminata
    const estancia = esParadaDeComida ? estanciaComida(sitio) : estanciaDe(sitio)

    // Si el sitio todavia no ha abierto, se espera; el plan lo dice en vez de
    // mandar a alguien a una puerta cerrada.
    const franja = franjaDelDia(sitio, dia)
    if (franja && llegada < franja.abre) {
      avisos.push({
        tipo: 'ajuste',
        mensaje: `${sitio.nombre} abre a las ${minutosATexto(franja.abre)}, así que movimos esa parada a esa hora.`,
      })
      llegada = franja.abre
    }

    // Choque con un evento del sitio: la misa de 12, un concierto, un cierre.
    const choque = eventos.find(
      (e) => e.sitioId === sitio.id && seSolapan(llegada, llegada + estancia, e),
    )
    if (choque) {
      const finEvento = aMinutos(choque.horaInicio) + (choque.duracionMinutos ?? 60)
      avisos.push({
        tipo: 'ajuste',
        mensaje: `Ese día hay «${choque.titulo}» en ${sitio.nombre} hasta las ${minutosATexto(finEvento)}; te dejamos la visita después.`,
      })
      llegada = finEvento
    }

    const salida = llegada + estancia
    if (salida > fin) return 'sin-tiempo'

    if (franja && salida > franja.cierra) {
      avisos.push({
        tipo: 'cierre',
        mensaje: `${sitio.nombre} cierra a las ${minutosATexto(franja.cierra)}: no alcanzaba y lo dejamos fuera.`,
      })
      return 'cerrado'
    }

    paradas.push({
      sitioId: sitio.id,
      orden: paradas.length + 1,
      horaLlegada: enHHMM(llegada),
      horaLlegadaTexto: minutosATexto(llegada),
      horaSalida: enHHMM(salida),
      minutosEstancia: estancia,
      esParadaDeComida,
      desdeAnterior: anterior
        ? {
            metros: viaje.distanciaMetros,
            texto: distanciaTexto(viaje.distanciaMetros),
            minutosCaminando: caminata,
          }
        : null,
    })

    metros += anterior ? viaje.distanciaMetros : 0
    costo += esParadaDeComida ? costoDeComida(sitio) : costoDe(sitio)
    reloj = salida
    anterior = sitio
    usados.add(sitio.id)
    return 'ok'
  }

  // Se recorre la secuencia insertando las paradas de comida al llegar su
  // franja: comer se decide por la hora, no por la posicion en la lista.
  const pendientes = [...secuencia]
  const franjasPendientes = preferencias.incluirComida ? [...FRANJAS_COMIDA] : []
  /// Descartados por quedar lejos de la parada de turno. Vuelven a la cola
  /// cada vez que el visitante se mueve: desde otro punto puede que si.
  let aplazados = []

  while (pendientes.length || franjasPendientes.length) {
    const franja = franjasPendientes[0]

    if (franja && reloj >= franja.desde && reloj < franja.hasta) {
      const sitio = comidaMasCercana(comidas, anterior ? punto(anterior) : origen, usados)
      franjasPendientes.shift()

      const donde = franja.texto === 'café' ? 'tomar café' : 'almorzar'
      const puesta = sitio
        ? agregar({ ...sitio, __franja: franja.clave }, { esParadaDeComida: true })
        : 'sin-sitio'

      if (puesta === 'ok') {
        pendientes.unshift(...aplazados)
        aplazados = []
      } else {
        // Que la parada de comida no quepa no es un detalle: se pidió
        // expresamente, y callarlo deja al visitante sin comer y sin saberlo.
        avisos.push({
          tipo: 'aviso',
          mensaje:
            puesta === 'lejos'
              ? `No hay dónde ${donde} a menos de ${CAMINATA_LARGA} m de esa parada; tendrás que alejarte un poco.`
              : `No pudimos encajar la parada para ${donde} en el tiempo disponible.`,
        })
      }
      continue
    }

    // La franja ya pasó sin llegar a usarse: se descarta sin ruido.
    if (franja && reloj >= franja.hasta) {
      franjasPendientes.shift()
      continue
    }

    if (!pendientes.length) break

    const sitio = pendientes.shift()
    const resultado = agregar(sitio)

    if (resultado === 'lejos') {
      aplazados.push(sitio)
    } else if (resultado === 'ok' && aplazados.length) {
      // El visitante cambió de sitio: lo que antes quedaba lejos vuelve a
      // entrar en la cola para medirse desde la parada nueva.
      pendientes.unshift(...aplazados)
      aplazados = []
    }
  }

  saltadasPorCaminata = aplazados.length
  if (saltadasPorCaminata) {
    avisos.push({
      tipo: 'aviso',
      mensaje: `Pediste evitar caminatas largas: dejamos fuera ${saltadasPorCaminata} parada(s) a más de ${CAMINATA_LARGA} m de la anterior.`,
    })
  }

  /// Un plan de una sola parada para toda una jornada no es un plan: hay que
  /// decir qué preferencia lo está estrechando, no dejarlo así sin más.
  if (paradas.length === 1 && preferencias.evitarCaminatasLargas && saltadasPorCaminata) {
    avisos.push({
      tipo: 'aviso',
      mensaje: 'Los sitios que elegiste quedan repartidos por el municipio: quita «evitar caminatas largas» o añade el modo en bicicleta para que quepan más paradas.',
    })
  }

  const totalMinutos = paradas.length ? reloj - inicioMinutos : 0
  const sobra = duracionMinutos - totalMinutos

  if (paradas.length && sobra >= 60) {
    avisos.push({
      tipo: 'aviso',
      mensaje: `Te sobra ${duracionTexto(sobra)}: hay margen para añadir otra parada desde el mapa.`,
    })
  }

  return {
    paradas,
    avisos,
    totalMinutos,
    distanciaMetros: metros,
    costoEstimado: costo,
    horaInicio: enHHMM(inicioMinutos),
    horaFin: enHHMM(reloj),
  }
}

/** ¿La visita pisa el horario de un evento del sitio? */
function seSolapan(llegada, salida, evento) {
  if (!evento.horaInicio) return false
  const inicio = aMinutos(evento.horaInicio)
  const fin = inicio + (evento.duracionMinutos ?? 60)
  return llegada < fin && salida > inicio
}

export { minutosATexto, enHHMM, esComida }
