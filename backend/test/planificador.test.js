import test from 'node:test'
import assert from 'node:assert/strict'

import {
  armar,
  filtrarCandidatos,
  estanciaDe,
  costoDe,
  CAMINATA_LARGA,
  ESTANCIA_POR_DEFECTO,
} from '../src/modules/planificador/planificador.itinerario.js'
import { generarCodigo, costoTexto, LARGO_CODIGO } from '../src/modules/planificador/planificador.service.js'
import { distanciaMetros } from '../src/shared/utils/distancias.js'
import { interpretarFecha, fechaLocalISO, formatoLargo } from '../src/shared/utils/fechas.js'

/** Sitio de prueba con lo mínimo que mira el algoritmo. */
const sitio = (id, nombre, lat, lng, extra = {}) => ({
  id,
  nombre,
  latitud: lat,
  longitud: lng,
  entradaLibre: true,
  servicios: { accesibleEnSilla: true },
  categoria: { slug: 'cultura', nombre: 'Cultura' },
  duracionSugerida: 30,
  ...extra,
})

/** Todos los días de 08:00 a 18:00. */
const SIEMPRE_ABIERTO = [0, 1, 2, 3, 4, 5, 6].map((dia) => ({ dia, abre: '08:00', cierra: '18:00' }))

/** Tramos por línea recta a 75 m/min, como el resto del portal. */
const tramoRecto = (desde, hasta) => {
  if (!desde) return { duracionSegundos: 0, distanciaMetros: 0 }
  const metros = distanciaMetros(
    { lat: Number(desde.latitud), lng: Number(desde.longitud) },
    { lat: Number(hasta.latitud), lng: Number(hasta.longitud) },
  )
  return { distanciaMetros: metros, duracionSegundos: Math.round((metros / 75) * 60) }
}

const base = (extra = {}) => ({
  candidatos: [],
  dia: 3,
  inicioMinutos: 9 * 60,
  duracionMinutos: 480,
  preferencias: {},
  tramo: tramoRecto,
  ...extra,
})

// --- Filtros --------------------------------------------------------------

test('sin coordenadas un sitio no entra en un plan', () => {
  const { validos, descartados } = filtrarCandidatos(
    [sitio(1, 'Con mapa', 6.18, -75.61), { ...sitio(2, 'Sin mapa', null, null), latitud: null, longitud: null }],
    { dia: 3, desde: 540, hasta: 1020 },
  )

  assert.equal(validos.length, 1)
  assert.equal(descartados.sinUbicacion, 1)
})

test('«solo sitios accesibles» deja fuera lo que no lo es', () => {
  const { validos, descartados } = filtrarCandidatos(
    [
      sitio(1, 'Con rampa', 6.18, -75.61),
      sitio(2, 'Con escalones', 6.181, -75.611, { servicios: { accesibleEnSilla: false } }),
    ],
    { dia: 3, desde: 540, hasta: 1020, soloAccesibles: true },
  )

  assert.deepEqual(validos.map((s) => s.id), [1])
  assert.equal(descartados.accesibilidad, 1)
})

test('un sitio cerrado ese día se descarta antes de armar nada', () => {
  const cerrado = sitio(2, 'Cierra los miércoles', 6.181, -75.611, {
    horarios: [{ dia: 4, abre: '09:00', cierra: '17:00' }],
  })

  const { descartados } = filtrarCandidatos([cerrado], { dia: 3, desde: 540, hasta: 1020 })
  assert.equal(descartados.cerrado, 1)
})

test('una ficha sin horarios cargados no se descarta: falta el dato, no el sitio', () => {
  const { validos } = filtrarCandidatos([sitio(1, 'Sin horarios', 6.18, -75.61)], {
    dia: 3,
    desde: 540,
    hasta: 1020,
  })
  assert.equal(validos.length, 1)
})

// --- Estancia y costo -----------------------------------------------------

test('la estancia sale de la ficha, y si no la hay, de la categoría', () => {
  assert.equal(estanciaDe({ duracionSugerida: 90, categoria: { slug: 'parques' } }), 90)
  assert.equal(estanciaDe({ categoria: { slug: 'parques' } }), 60)
  assert.equal(estanciaDe({ categoria: { slug: 'sin-tabla' } }), ESTANCIA_POR_DEFECTO)
})

test('el costo de una parada es la tarifa más barata, y cero si la entrada es libre', () => {
  assert.equal(costoDe({ entradaLibre: true, tarifas: [{ valor: 15000 }] }), 0)
  assert.equal(costoDe({ entradaLibre: false, tarifas: [{ valor: 15000 }, { valor: 4000 }] }), 4000)
  assert.equal(costoDe({ entradaLibre: false, tarifas: [] }), 0)
})

test('el costo se escribe en pesos y dice «Gratis» cuando no cuesta', () => {
  assert.equal(costoTexto(0), 'Gratis')
  assert.match(costoTexto(35000), /35\.000/)
})

// --- Armado del itinerario ------------------------------------------------

test('las paradas salen con hora de llegada, de salida y en orden', () => {
  const plan = armar(
    base({
      candidatos: [
        sitio(1, 'Primera', 6.1840, -75.6110, { horarios: SIEMPRE_ABIERTO }),
        sitio(2, 'Segunda', 6.1845, -75.6115, { horarios: SIEMPRE_ABIERTO }),
        sitio(3, 'Tercera', 6.1850, -75.6120, { horarios: SIEMPRE_ABIERTO }),
      ],
    }),
  )

  assert.equal(plan.paradas.length, 3)
  assert.deepEqual(plan.paradas.map((p) => p.orden), [1, 2, 3])
  assert.equal(plan.paradas[0].horaLlegada, '09:00')
  assert.equal(plan.paradas[0].horaSalida, '09:30')
  /// La primera parada no viene de ninguna: no lleva tramo anterior.
  assert.equal(plan.paradas[0].desdeAnterior, null)
  assert.ok(plan.paradas[1].desdeAnterior.metros > 0)
})

test('el plan no se pasa del tiempo disponible', () => {
  const plan = armar(
    base({
      duracionMinutos: 90,
      candidatos: [
        sitio(1, 'Una', 6.1840, -75.6110, { horarios: SIEMPRE_ABIERTO, duracionSugerida: 60 }),
        sitio(2, 'Dos', 6.1845, -75.6115, { horarios: SIEMPRE_ABIERTO, duracionSugerida: 60 }),
        sitio(3, 'Tres', 6.1850, -75.6120, { horarios: SIEMPRE_ABIERTO, duracionSugerida: 60 }),
      ],
    }),
  )

  assert.ok(plan.totalMinutos <= 90)
  assert.equal(plan.paradas.length, 1)
})

test('si el sitio abre más tarde, la parada se mueve y se explica', () => {
  const plan = armar(
    base({
      candidatos: [
        sitio(1, 'Abre a las once', 6.1840, -75.6110, {
          horarios: [{ dia: 3, abre: '11:00', cierra: '18:00' }],
        }),
      ],
    }),
  )

  assert.equal(plan.paradas[0].horaLlegada, '11:00')
  const ajuste = plan.avisos.find((a) => a.tipo === 'ajuste')
  assert.match(ajuste.mensaje, /abre a las 11 a\. m\./)
})

test('un evento del sitio corre la visita a después y lo cuenta', () => {
  const plan = armar(
    base({
      /// Llegaría a las 11:45 y se iría a las 12:15: pisa la misa de 12.
      inicioMinutos: 11 * 60 + 45,
      candidatos: [sitio(1, 'Iglesia', 6.1840, -75.6110, { horarios: SIEMPRE_ABIERTO })],
      eventos: [{ sitioId: 1, titulo: 'Misa de 12', horaInicio: '12:00', duracionMinutos: 60 }],
    }),
  )

  assert.equal(plan.paradas[0].horaLlegada, '13:00')
  const ajuste = plan.avisos.find((a) => a.tipo === 'ajuste')
  assert.match(ajuste.mensaje, /Misa de 12/)
})

test('salir justo cuando empieza el evento no cuenta como choque', () => {
  const plan = armar(
    base({
      /// Llega a las 11:30 y se va a las 12:00, cuando la misa empieza.
      inicioMinutos: 11 * 60 + 30,
      candidatos: [sitio(1, 'Iglesia', 6.1840, -75.6110, { horarios: SIEMPRE_ABIERTO })],
      eventos: [{ sitioId: 1, titulo: 'Misa de 12', horaInicio: '12:00', duracionMinutos: 60 }],
    }),
  )

  assert.equal(plan.paradas[0].horaLlegada, '11:30')
  assert.ok(!plan.avisos.some((a) => a.tipo === 'ajuste'))
})

test('«evitar caminatas largas» deja fuera lo que está a más de 800 m', () => {
  const lejano = sitio(3, 'Al otro lado', 6.2100, -75.6400, { horarios: SIEMPRE_ABIERTO })
  const candidatos = [
    sitio(1, 'Cerca', 6.1840, -75.6110, { horarios: SIEMPRE_ABIERTO }),
    sitio(2, 'También cerca', 6.1845, -75.6115, { horarios: SIEMPRE_ABIERTO }),
    lejano,
  ]

  const suelto = armar(base({ candidatos }))
  const acotado = armar(base({ candidatos, preferencias: { evitarCaminatasLargas: true } }))

  assert.equal(suelto.paradas.length, 3)
  assert.equal(acotado.paradas.length, 2)
  assert.ok(!acotado.paradas.some((p) => p.sitioId === lejano.id))
  assert.match(
    acotado.avisos.find((a) => /caminatas largas/.test(a.mensaje)).mensaje,
    new RegExp(String(CAMINATA_LARGA)),
  )
})

test('todas las etapas respetan el límite cuando se pide evitar caminatas largas', () => {
  const plan = armar(
    base({
      candidatos: [
        sitio(1, 'Uno', 6.1840, -75.6110, { horarios: SIEMPRE_ABIERTO }),
        sitio(2, 'Dos', 6.1845, -75.6115, { horarios: SIEMPRE_ABIERTO }),
        sitio(3, 'Tres', 6.1900, -75.6180, { horarios: SIEMPRE_ABIERTO }),
      ],
      preferencias: { evitarCaminatasLargas: true },
    }),
  )

  for (const parada of plan.paradas.slice(1)) {
    assert.ok(parada.desdeAnterior.metros <= CAMINATA_LARGA)
  }
})

test('«incluir comida» mete una parada de almuerzo en su franja', () => {
  const plan = armar(
    base({
      inicioMinutos: 11 * 60,
      candidatos: [
        sitio(1, 'Museo', 6.1840, -75.6110, { horarios: SIEMPRE_ABIERTO, duracionSugerida: 70 }),
        sitio(2, 'Teatro', 6.1845, -75.6115, { horarios: SIEMPRE_ABIERTO }),
      ],
      comidas: [
        sitio(9, 'Fonda', 6.1842, -75.6112, {
          horarios: SIEMPRE_ABIERTO,
          categoria: { slug: 'gastronomia', nombre: 'Gastronomía' },
          entradaLibre: false,
          atributos: { rangoPrecio: '$' },
        }),
      ],
      preferencias: { incluirComida: true },
    }),
  )

  const almuerzo = plan.paradas.find((p) => p.esParadaDeComida)
  assert.ok(almuerzo, 'debería haber una parada de comida')
  assert.equal(almuerzo.sitioId, 9)
  /// Se come dentro de la franja de almuerzo, no a las cuatro de la tarde.
  assert.ok(almuerzo.horaLlegada >= '12:00' && almuerzo.horaLlegada < '14:00')
  assert.equal(plan.costoEstimado, 18_000)
})

test('un restaurante que ya está en el plan no se repite como parada de comida', () => {
  const fonda = sitio(9, 'Fonda', 6.1842, -75.6112, {
    horarios: SIEMPRE_ABIERTO,
    categoria: { slug: 'gastronomia', nombre: 'Gastronomía' },
    duracionSugerida: 120,
  })

  const plan = armar(
    base({
      inicioMinutos: 11 * 60,
      candidatos: [fonda, sitio(2, 'Museo', 6.1845, -75.6115, { horarios: SIEMPRE_ABIERTO })],
      comidas: [fonda],
      preferencias: { incluirComida: true },
    }),
  )

  const ids = plan.paradas.map((p) => p.sitioId)
  assert.equal(new Set(ids).size, ids.length, `hay paradas repetidas: ${ids}`)
})

test('sin candidatos válidos el plan sale vacío y lo dice en español', () => {
  const plan = armar(
    base({
      candidatos: [sitio(1, 'Cerrado hoy', 6.184, -75.611, { horarios: [{ dia: 4, abre: '09:00', cierra: '10:00' }] })],
    }),
  )

  assert.equal(plan.paradas.length, 0)
  assert.ok(plan.avisos.length > 0)
  assert.match(plan.avisos.at(-1).mensaje, /No encontramos sitios/)
})

test('los totales cuadran con las paradas', () => {
  const plan = armar(
    base({
      candidatos: [
        sitio(1, 'Uno', 6.1840, -75.6110, { horarios: SIEMPRE_ABIERTO, entradaLibre: false, tarifas: [{ valor: 4000 }] }),
        sitio(2, 'Dos', 6.1845, -75.6115, { horarios: SIEMPRE_ABIERTO, entradaLibre: false, tarifas: [{ valor: 6000 }] }),
      ],
    }),
  )

  const sumaTramos = plan.paradas.reduce((s, p) => s + (p.desdeAnterior?.metros ?? 0), 0)
  assert.equal(plan.distanciaMetros, sumaTramos)
  assert.equal(plan.costoEstimado, 10_000)
  assert.equal(plan.totalMinutos, 60 + plan.paradas[1].desdeAnterior.minutosCaminando)
})

// --- Código del plan ------------------------------------------------------

test('el código tiene el largo pactado y evita los caracteres que se confunden', () => {
  for (let i = 0; i < 200; i += 1) {
    const codigo = generarCodigo()
    assert.equal(codigo.length, LARGO_CODIGO)
    assert.match(codigo, /^[A-Z0-9]+$/)
    /// Ni O ni 0, ni I ni 1: el código se dicta por teléfono.
    assert.doesNotMatch(codigo, /[O0I1]/)
  }
})

test('dos códigos seguidos no se repiten', () => {
  const codigos = new Set(Array.from({ length: 500 }, generarCodigo))
  assert.equal(codigos.size, 500)
})

// --- Fechas de formulario -------------------------------------------------

test('una fecha sin hora es ese día en Colombia, no el anterior', () => {
  const fecha = interpretarFecha('2026-08-29')

  assert.equal(fechaLocalISO(fecha), '2026-08-29')
  assert.match(formatoLargo(fecha), /29 de agosto de 2026/)
  /// Con `new Date()` a secas caería el 28: son las 7 p. m. del día anterior.
  assert.notEqual(fechaLocalISO(new Date('2026-08-29')), '2026-08-29')
})

test('un instante completo se respeta tal cual', () => {
  const fecha = interpretarFecha('2026-08-29T15:30:00.000Z')
  assert.equal(fecha.toISOString(), '2026-08-29T15:30:00.000Z')
})
