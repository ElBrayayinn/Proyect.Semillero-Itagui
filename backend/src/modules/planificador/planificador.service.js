/**
 * Planificador de visita y «Mi recorrido».
 *
 * El visitante contesta cuatro preguntas —cuándo viene, cuánto tiempo tiene,
 * con quién y qué le interesa— y recibe un itinerario con horas, distancias y
 * costo estimado, guardado con un código para volver a él o compartirlo.
 *
 * Tres decisiones de fondo:
 *
 *  · **El plan se guarda sin cuenta.** No hay login en el portal público: el
 *    código *es* la credencial, y por eso se genera con alfabeto sin letras
 *    ambiguas y suficiente entropía para que no se adivine el plan de nadie.
 *  · **Los tiempos entre paradas salen de ArcGIS cuando hay clave, y de la
 *    línea recta cuando no.** El plan lo dice; no se calla que es una
 *    estimación.
 *  · **Cada ajuste se explica.** Si una parada se mueve porque el sitio abre
 *    más tarde o porque ese día hay misa, el plan lo cuenta con palabras.
 */

import crypto from 'node:crypto'

import { ErrorNoEncontrado, ErrorReglaDeNegocio } from '../../shared/errors/index.js'
import { distanciaMetros, distanciaTexto, duracionTexto } from '../../shared/utils/distancias.js'
import { aMinutos } from '../../shared/utils/horarios.js'
import {
  formatoLargo,
  desdeHoraLocal,
  fechaLocalISO,
  diaSemanaLocal,
  partesLocales,
} from '../../shared/utils/fechas.js'
import { registrarDesde as registrarAnalitica } from '../analitica/analitica.service.js'
import { tiemposEntre, VELOCIDADES } from '../rutas/rutas.service.js'
import * as repositorio from './planificador.repository.js'
import { armar, estanciaDe, costoDe, enHHMM } from './planificador.itinerario.js'

/**
 * Alfabeto del codigo: sin O ni 0, sin I ni 1.
 *
 * El codigo se dicta por teléfono y se copia a mano de una pantalla; las
 * letras que se confunden con números garantizan planes que nadie encuentra.
 */
const ALFABETO = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
export const LARGO_CODIGO = 8

/** Días que vive un plan guardado. */
export const DIAS_VIGENCIA = 90

/** Hora a la que arranca el paseo si no se pide otra. */
export const HORA_INICIO_POR_DEFECTO = '09:00'

/** Genera un código legible. 32^8 combinaciones: no se adivina. */
export function generarCodigo() {
  const bytes = crypto.randomBytes(LARGO_CODIGO)
  return Array.from(bytes, (b) => ALFABETO[b % ALFABETO.length]).join('')
}

/** Código libre. Reintenta por si acaso, en vez de fiarse de la probabilidad. */
async function codigoDisponible() {
  for (let intento = 0; intento < 5; intento += 1) {
    const codigo = generarCodigo()
    if (!(await repositorio.existeCodigo(codigo))) return codigo
  }
  throw new ErrorReglaDeNegocio('No pudimos generar el código del plan. Inténtalo de nuevo')
}

/** Intereses del formulario a slugs de categoría. */
const A_CATEGORIA = {
  parques: 'parques',
  gastronomia: 'gastronomia',
  patrimonio: 'patrimonio',
  cultura: 'cultura',
  naturaleza: 'naturaleza',
  compras: 'compras',
  deporte: 'deporte',
  'vida-nocturna': 'gastronomia',
}

const aCategorias = (intereses = []) => [
  ...new Set(intereses.map((i) => A_CATEGORIA[i] ?? i).filter(Boolean)),
]

/**
 * Cuántas paradas se le proponen a cada compañía.
 *
 * Con niños se anda más despacio y se ve menos; un grupo tampoco entra y sale
 * de cinco sitios en una mañana. No es un capricho: marca cuántos candidatos
 * se piden a la base.
 */
const PARADAS_POR_COMPANIA = { SOLO: 6, PAREJA: 5, FAMILIA: 4, GRUPO: 4 }

/** Sitio tal como se pinta en una parada del plan. */
const aSitio = (sitio) => ({
  id: sitio.id,
  slug: sitio.slug,
  nombre: sitio.nombre,
  entradilla: sitio.entradilla,
  comuna: sitio.comuna,
  direccion: sitio.direccion,
  categoria: sitio.categoria,
  entradaLibre: sitio.entradaLibre,
  accesible: Boolean(sitio.servicios?.accesibleEnSilla),
  ubicacion: { lat: Number(sitio.latitud), lng: Number(sitio.longitud) },
  imagen: sitio.imagenPortada
    ? {
        url: sitio.imagenPortada.url,
        miniatura: sitio.imagenPortada.urlMiniatura ?? sitio.imagenPortada.url,
        alt: sitio.imagenPortada.textoAlternativo,
      }
    : null,
})

/**
 * Construye la función de tramos que usa el algoritmo.
 *
 * Se pide **una** matriz para todos los sitios en juego y luego se consulta en
 * memoria: pedir una ruta por cada par gastaría créditos a puñados.
 */
async function tramosEntre(sitios, origen, modo) {
  const puntos = [
    ...(origen ? [origen] : []),
    ...sitios.map((s) => ({ lat: Number(s.latitud), lng: Number(s.longitud) })),
  ]

  const { filas, aproximada } = await tiemposEntre(puntos, modo)
  const indice = new Map(sitios.map((s, i) => [s.id, origen ? i + 1 : i]))

  const tramo = (desde, hasta) => {
    const j = indice.get(hasta.id)
    const i = desde ? indice.get(desde.id) : origen ? 0 : null

    if (i == null || j == null) return { duracionSegundos: 0, distanciaMetros: 0 }
    return filas[i]?.[j] ?? { duracionSegundos: 0, distanciaMetros: 0 }
  }

  return { tramo, aproximada }
}

/**
 * Genera el itinerario y lo guarda.
 *
 * @param {object} entrada Lo que contestó el visitante en el formulario.
 */
export async function generar(entrada, req) {
  const {
    fecha,
    duracionMinutos,
    horaInicio = HORA_INICIO_POR_DEFECTO,
    compania,
    intereses = [],
    comuna,
    preferencias = {},
    origen = null,
    modo = 'PIE',
  } = entrada

  const fechaISO = fecha ? fechaLocalISO(fecha) : fechaLocalISO(new Date())
  const dia = diaSemanaLocal(desdeHoraLocal(fechaISO, '12:00'))
  const inicioMinutos = aMinutos(horaInicio)

  const cuantas = PARADAS_POR_COMPANIA[compania] ?? 5
  const categorias = aCategorias(intereses)

  // Se piden mas candidatos de los que caben: el algoritmo descarta por
  // horario, accesibilidad y tiempo, y quedarse corto daria planes de dos
  // paradas para una jornada completa.
  const [posibles, comidas] = await Promise.all([
    repositorio.candidatos({ categorias, comuna }, Math.max(cuantas * 4, 16)),
    preferencias.incluirComida ? repositorio.paraComer(comuna) : Promise.resolve([]),
  ])

  if (!posibles.length) {
    throw new ErrorReglaDeNegocio(
      'No encontramos sitios que encajen con lo que elegiste. Prueba con otros intereses',
      { intereses: 'Sin resultados' },
      'SIN_CANDIDATOS',
    )
  }

  const enJuego = [...posibles, ...comidas.filter((c) => !posibles.some((p) => p.id === c.id))]
  const { tramo, aproximada } = await tramosEntre(enJuego, origen, modo)

  const eventos = await repositorio.eventosDelDia(
    enJuego.map((s) => s.id),
    desdeHoraLocal(fechaISO, '00:00'),
    desdeHoraLocal(fechaISO, '23:59'),
  )

  const plan = armar({
    candidatos: posibles,
    comidas,
    eventos: eventos.filter((e) => !e.todoElDia && e.horaInicio),
    dia,
    inicioMinutos,
    duracionMinutos,
    preferencias,
    tramo,
    origen,
  })

  if (!plan.paradas.length) {
    throw new ErrorReglaDeNegocio(
      plan.avisos.at(-1)?.mensaje ?? 'No pudimos armar un plan con esos datos',
      null,
      'PLAN_VACIO',
    )
  }

  if (aproximada) {
    plan.avisos.push({
      tipo: 'aviso',
      mensaje: 'Los tiempos de caminata son una estimación en línea recta: el trayecto real puede ser algo mayor.',
    })
  }

  const guardado = await repositorio.crear({
    codigo: await codigoDisponible(),
    fechaVisita: desdeHoraLocal(fechaISO, horaInicio),
    duracionDisponibleMinutos: duracionMinutos,
    compania: compania ?? null,
    intereses,
    preferencias,
    paradas: plan.paradas,
    totalMinutos: plan.totalMinutos,
    distanciaMetros: plan.distanciaMetros,
    costoEstimado: plan.costoEstimado,
    avisos: plan.avisos,
    fechaExpiracion: new Date(Date.now() + DIAS_VIGENCIA * 24 * 60 * 60 * 1000),
  })

  registrarAnalitica(req, { tipo: 'RECORRIDO_CREADO', entidadId: guardado.id })

  return componer(guardado, enJuego)
}

/** Recupera un plan guardado por su código. */
export async function obtener(codigo, req) {
  const plan = await exigirPlan(codigo)
  const sitios = await repositorio.porIds(plan.paradas.map((p) => p.sitioId))

  if (req) registrarAnalitica(req, { tipo: 'VISTA_RECORRIDO', entidadId: plan.id })
  return componer(plan, sitios)
}

async function exigirPlan(codigo) {
  const plan = await repositorio.porCodigo(String(codigo).toUpperCase())
  if (!plan) {
    throw new ErrorNoEncontrado(
      'No encontramos ese plan. Revisa el código o arma uno nuevo con el planificador',
    )
  }
  if (plan.fechaExpiracion && plan.fechaExpiracion < new Date()) {
    throw new ErrorNoEncontrado('Ese plan ya caducó. Arma uno nuevo con el planificador')
  }
  return plan
}

/**
 * Edita el plan: reordenar, quitar, añadir o cambiar la hora de salida.
 *
 * Al tocar las paradas se rehacen las horas y los totales. Dejar la lista
 * nueva con las horas viejas daría un plan que no se sostiene.
 */
export async function actualizar(codigo, cambios, req) {
  const plan = await exigirPlan(codigo)

  const sitioIds = cambios.paradas
    ? cambios.paradas.map((p) => p.sitioId)
    : plan.paradas.map((p) => p.sitioId)

  if (!sitioIds.length) {
    throw new ErrorReglaDeNegocio('Un plan necesita al menos una parada', {
      paradas: 'Deja al menos una',
    })
  }

  const sitios = await repositorio.porIds(sitioIds)
  const faltante = sitioIds.find((id) => !sitios.some((s) => s.id === id))
  if (faltante) throw new ErrorNoEncontrado(`El sitio ${faltante} ya no está disponible`)

  /// Se respeta el orden que mandó el visitante: aquí manda quien edita.
  const enOrden = sitioIds.map((id) => sitios.find((s) => s.id === id))

  const fechaVisita = cambios.fecha
    ? desdeHoraLocal(fechaLocalISO(cambios.fecha), cambios.horaInicio ?? '09:00')
    : plan.fechaVisita

  // La hora guardada se lee en horario de Bogotá, no en el del servidor: un
  // plan que arranca a las 9:00 no puede volverse de las 14:00 al editarlo.
  const horaInicio =
    cambios.horaInicio ??
    (plan.fechaVisita
      ? `${String(partesLocales(plan.fechaVisita).hora).padStart(2, '0')}:${String(partesLocales(plan.fechaVisita).minuto).padStart(2, '0')}`
      : HORA_INICIO_POR_DEFECTO)

  const recalculado = await recalcular(enOrden, {
    fechaVisita,
    horaInicio,
    estancias: Object.fromEntries(
      (cambios.paradas ?? plan.paradas).map((p) => [p.sitioId, p.minutosEstancia]),
    ),
    modo: cambios.modo ?? 'PIE',
  })

  const actualizado = await repositorio.actualizar(plan.codigo, {
    ...(cambios.fecha ? { fechaVisita } : {}),
    paradas: recalculado.paradas,
    totalMinutos: recalculado.totalMinutos,
    distanciaMetros: recalculado.distanciaMetros,
    costoEstimado: recalculado.costoEstimado,
    avisos: recalculado.avisos,
  })

  if (req) {
    registrarAnalitica(req, { tipo: 'RECORRIDO_CREADO', entidadId: plan.id })
  }

  return componer(actualizado, sitios)
}

/**
 * Rehace horas, distancias y costo de una lista de paradas ya ordenada.
 *
 * A diferencia de `generar`, aquí no se descarta nada ni se reordena: el
 * visitante ya decidió, y el sistema solo pone las horas al día.
 */
async function recalcular(sitios, { fechaVisita, horaInicio, estancias, modo }) {
  const fechaISO = fechaLocalISO(fechaVisita ?? new Date())
  const { tramo, aproximada } = await tramosEntre(sitios, null, modo)

  let reloj = aMinutos(horaInicio)
  let metros = 0
  let costo = 0
  let anterior = null
  const paradas = []
  const avisos = []

  const dia = diaSemanaLocal(desdeHoraLocal(fechaISO, '12:00'))

  for (const sitio of sitios) {
    const viaje = anterior ? tramo(anterior, sitio) : { duracionSegundos: 0, distanciaMetros: 0 }
    const caminata = Math.round(viaje.duracionSegundos / 60)
    const estancia = estancias?.[sitio.id] ?? estanciaDe(sitio)

    const llegada = reloj + caminata
    const salida = llegada + estancia

    const franja = (sitio.horarios ?? []).find((h) => Number(h.dia) === dia && !h.cerrado)
    if (!franja) {
      avisos.push({
        tipo: 'cierre',
        mensaje: `${sitio.nombre} está cerrado ese día. Puedes quitarlo o cambiar la fecha.`,
      })
    } else if (franja.cierra && salida > aMinutos(franja.cierra)) {
      avisos.push({
        tipo: 'cierre',
        mensaje: `Llegarías a ${sitio.nombre} cuando ya está cerrado. Adelanta la salida o quita una parada.`,
      })
    }

    paradas.push({
      sitioId: sitio.id,
      orden: paradas.length + 1,
      horaLlegada: enHHMM(llegada),
      horaSalida: enHHMM(salida),
      minutosEstancia: estancia,
      esParadaDeComida: sitio.categoria?.slug === 'gastronomia',
      desdeAnterior: anterior
        ? {
            metros: viaje.distanciaMetros,
            texto: distanciaTexto(viaje.distanciaMetros),
            minutosCaminando: caminata,
          }
        : null,
    })

    metros += anterior ? viaje.distanciaMetros : 0
    costo += costoDe(sitio)
    reloj = salida
    anterior = sitio
  }

  if (aproximada) {
    avisos.push({
      tipo: 'aviso',
      mensaje: 'Los tiempos de caminata son una estimación en línea recta.',
    })
  }

  return {
    paradas,
    avisos,
    totalMinutos: reloj - aMinutos(horaInicio),
    distanciaMetros: metros,
    costoEstimado: costo,
  }
}

/** Plan completo, con los sitios expandidos y los totales ya redactados. */
function componer(plan, sitios) {
  const porId = new Map(sitios.map((s) => [s.id, s]))

  return {
    codigo: plan.codigo,
    fechaVisita: plan.fechaVisita,
    fechaTexto: plan.fechaVisita ? formatoLargo(plan.fechaVisita) : null,
    duracionDisponibleMinutos: plan.duracionDisponibleMinutos,
    compania: plan.compania,
    intereses: plan.intereses ?? [],
    preferencias: plan.preferencias ?? {},
    paradas: plan.paradas
      .map((parada) => {
        const sitio = porId.get(parada.sitioId)
        return sitio ? { ...parada, sitio: aSitio(sitio) } : null
      })
      /// Un sitio despublicado desaparece de la lista, no rompe el plan.
      .filter(Boolean),
    totales: {
      paradas: plan.paradas.length,
      minutos: plan.totalMinutos,
      duracionTexto: duracionTexto(plan.totalMinutos),
      metros: plan.distanciaMetros,
      distanciaTexto: distanciaTexto(plan.distanciaMetros),
      costo: Number(plan.costoEstimado ?? 0),
      costoTexto: costoTexto(Number(plan.costoEstimado ?? 0)),
    },
    avisos: plan.avisos ?? [],
    /// El enlace que el visitante comparte con quien lo acompaña.
    enlace: `/mi-recorrido/${plan.codigo}`,
    expiraEl: plan.fechaExpiracion,
  }
}

/** «~ 35.000» o «Gratis» cuando no cuesta nada. */
export function costoTexto(pesos) {
  if (!pesos) return 'Gratis'
  return `~ ${new Intl.NumberFormat('es-CO').format(Math.round(pesos))}`
}

/** Purga de planes caducados. La llama la tarea diaria. */
export async function purgarPlanes() {
  const { count } = await repositorio.purgar()
  return count
}

export { aSitio, VELOCIDADES, distanciaMetros }
