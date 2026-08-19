/**
 * Rutas del portal.
 *
 * El visitante no debe salir del portal para llegar a un sitio, y de ahi salen
 * las tres reglas que este service hace cumplir:
 *
 *  · **El backend es el proxy.** La clave de ArcGIS no sale del servidor. El
 *    navegador pide `/api/rutas/...` y recibe geometria e indicaciones ya
 *    traducidas.
 *  · **Cada credito se gasta una sola vez.** La respuesta se cachea 24 horas
 *    por origen redondeado a tres decimales, destino y modo. Tres decimales son
 *    unos cien metros: dos personas en la misma esquina comparten ruta.
 *  · **Si ArcGIS se cae, el portal sigue.** Se responde con la distancia en
 *    linea recta y `rutaAproximada: true`, para que el mapa dibuje algo y avise
 *    de que es una estimacion, en vez de quedarse en blanco.
 */

import { ErrorNoEncontrado, ErrorReglaDeNegocio } from '../../shared/errors/index.js'
import { distanciaMetros, distanciaTexto, duracionTexto, puntoDe } from '../../shared/utils/distancias.js'
import { registrarDesde as registrarAnalitica } from '../analitica/analitica.service.js'
import logger from '../../shared/lib/logger.js'
import config from '../../config/index.js'
import * as repositorio from './rutas.repository.js'
import * as arcgis from './rutas.arcgis.js'
import { ordenarPorCercania } from './rutas.orden.js'

/**
 * Decimales a los que se redondea el origen para la llave de cache.
 *
 * Tres decimales son unos 110 m: suficiente para que dos visitantes en la
 * misma cuadra reciban la misma ruta y no se paguen dos consultas, y poco como
 * para que la primera indicacion siga teniendo sentido.
 */
export const DECIMALES_ORIGEN = 3

/** Velocidades de la estimacion en linea recta, en metros por segundo. */
export const VELOCIDADES = {
  /// 4,5 km/h, el mismo paso llano que usa el resto del portal.
  PIE: 75 / 60,
  /// 15 km/h por ciudad, con semáforos y andenes.
  BICICLETA: 15_000 / 3600,
  /// 25 km/h, la media urbana real de Itagüí, no la velocidad máxima.
  VEHICULO: 25_000 / 3600,
}

const MODO_TEXTO = { PIE: 'a pie', BICICLETA: 'en bicicleta', VEHICULO: 'en vehículo' }

const redondear = (valor, decimales) => Number(Number(valor).toFixed(decimales))

/**
 * Llave de cache: modo, origen redondeado y el resto de paradas.
 *
 * El origen se redondea porque es el que cambia con cada visitante; los
 * destinos vienen del inventario y ya son estables.
 */
export function llaveDeCache(puntos, modo, { optimizar = false } = {}) {
  const [origen, ...destinos] = puntos
  const partes = [
    modo,
    `${redondear(origen.lat, DECIMALES_ORIGEN)},${redondear(origen.lng, DECIMALES_ORIGEN)}`,
    ...destinos.map((p) => `${redondear(p.lat, 5)},${redondear(p.lng, 5)}`),
  ]
  if (optimizar) partes.push('opt')
  return partes.join('|')
}

/**
 * Ruta en linea recta.
 *
 * La distancia es la del vuelo del pájaro, que siempre queda por debajo de la
 * real; por eso la respuesta lo dice con todas las letras en vez de dejar que
 * alguien la tome por buena.
 */
export function aproximar(puntos, modo) {
  let metros = 0
  for (let i = 1; i < puntos.length; i += 1) {
    metros += distanciaMetros(puntos[i - 1], puntos[i]) ?? 0
  }

  const segundos = Math.round(metros / VELOCIDADES[modo])

  return {
    geometria: puntos.map((p) => [p.lng, p.lat]),
    distanciaMetros: metros,
    duracionSegundos: segundos,
    indicaciones: [
      {
        texto: `Dirígete ${MODO_TEXTO[modo]} hacia el destino: ${distanciaTexto(metros)} en línea recta`,
        distancia: metros,
        duracionSegundos: segundos,
        maniobra: 'seguir',
      },
    ],
    orden: puntos.map((_, i) => String(i)),
  }
}

/**
 * Resuelve una ruta: cache, ArcGIS y, si falla, linea recta.
 *
 * Es el unico camino por el que se pide una ruta, para que el cacheo y la
 * degradacion no dependan de que cada endpoint se acuerde de hacerlos.
 */
export async function resolver(puntos, modo, { optimizar = false, cachear = true } = {}) {
  const llave = llaveDeCache(puntos, modo, { optimizar })

  if (cachear) {
    const guardada = await repositorio.buscarEnCache(llave)
    if (guardada) return { ...guardada, rutaAproximada: guardada.rutaAproximada ?? false, deCache: true }
  }

  if (!arcgis.disponible()) {
    return {
      ...aproximar(puntos, modo),
      rutaAproximada: true,
      deCache: false,
      aviso: 'El servicio de rutas no está configurado: mostramos la distancia en línea recta',
    }
  }

  try {
    const ruta = await arcgis.calcularRuta(puntos, modo, { optimizar })
    const resultado = { ...ruta, rutaAproximada: false }

    if (cachear) {
      const expira = new Date(Date.now() + config.arcgis.cacheHoras * 60 * 60 * 1000)
      /// Guardar en caché no puede tumbar una ruta ya calculada.
      await repositorio
        .guardarEnCache(llave, modo, resultado, expira)
        .catch((error) => logger.aviso(`No se pudo cachear la ruta: ${error.message}`))
    }

    return { ...resultado, deCache: false }
  } catch (error) {
    // Una caida de ArcGIS no puede dejar al visitante sin saber por donde ir:
    // se degrada a linea recta, se avisa y el fallo queda en el log.
    //
    // El respaldo **no se cachea**. Guardarlo condenaria a esa ruta a mostrar
    // una linea recta durante 24 horas aunque el servicio se recupere a los
    // dos minutos.
    logger.aviso(`ArcGIS no respondió, se degrada a línea recta: ${error.motivo ?? error.message}`)
    return {
      ...aproximar(puntos, modo),
      rutaAproximada: true,
      deCache: false,
      aviso: 'El servicio de rutas no está disponible: esta es una estimación en línea recta',
    }
  }
}

/** Forma en la que una ruta sale hacia el frontend. */
function aRespuesta(ruta, extra = {}) {
  return {
    geometria: ruta.geometria,
    distanciaMetros: ruta.distanciaMetros,
    distanciaTexto: distanciaTexto(ruta.distanciaMetros),
    duracionSegundos: ruta.duracionSegundos,
    duracionTexto: duracionTexto(Math.round(ruta.duracionSegundos / 60)),
    indicaciones: ruta.indicaciones,
    rutaAproximada: ruta.rutaAproximada,
    aviso: ruta.aviso ?? null,
    ...extra,
  }
}

/** Sitio publicado con coordenadas, o el 404 que corresponda. */
async function exigirSitioUbicado(id) {
  const sitio = await repositorio.sitioPublicado(id)
  if (!sitio) throw new ErrorNoEncontrado('No encontramos ese sitio')

  const punto = puntoDe(sitio)
  if (!punto) {
    throw new ErrorReglaDeNegocio(
      `«${sitio.nombre}» todavía no tiene ubicación en el mapa, así que no podemos calcular la ruta`,
      null,
      'SITIO_SIN_UBICACION',
    )
  }

  return { sitio, punto }
}

/**
 * Ruta desde donde esta el visitante hasta un sitio.
 *
 * Aqui se registra `INICIO_RUTA`: es el momento en que alguien decide ir.
 */
export async function calcular({ origen, destinoSitioId, modo }, req) {
  const { sitio, punto } = await exigirSitioUbicado(destinoSitioId)
  const ruta = await resolver([origen, punto], modo)

  registrarAnalitica(req, { tipo: 'INICIO_RUTA', entidadId: sitio.id })

  return aRespuesta(ruta, {
    modo,
    destino: {
      id: sitio.id,
      slug: sitio.slug,
      nombre: sitio.nombre,
      direccion: sitio.direccion,
      comuna: sitio.comuna,
      ubicacion: punto,
    },
  })
}

/**
 * Recalcula la ruta cuando el visitante se desvia.
 *
 * No registra `INICIO_RUTA` otra vez: el viaje ya se contó al empezar, y
 * volver a contarlo en cada desvío convertiría un paseo con mala señal en
 * varios viajes en las estadísticas.
 */
export async function recalcular({ origen, destinoSitioId, modo }) {
  const { sitio, punto } = await exigirSitioUbicado(destinoSitioId)
  const ruta = await resolver([origen, punto], modo)

  return aRespuesta(ruta, {
    modo,
    recalculada: true,
    destino: { id: sitio.id, slug: sitio.slug, nombre: sitio.nombre, ubicacion: punto },
  })
}

/**
 * Ruta de un recorrido curado, parada por parada y en su orden.
 *
 * El orden lo decidio quien armo el recorrido y no se toca: el paseo cuenta
 * una historia, y reordenarlo por cercanía la rompería.
 */
export async function deRecorrido(id, { origen, modo }, req) {
  const recorrido = await repositorio.recorridoPublicado(id)
  if (!recorrido) throw new ErrorNoEncontrado('No encontramos ese recorrido')

  const paradas = recorrido.paradas.filter((p) => puntoDe(p.sitio))
  if (paradas.length < 2) {
    throw new ErrorReglaDeNegocio(
      'El recorrido no tiene suficientes paradas ubicadas en el mapa',
      null,
      'RECORRIDO_SIN_UBICACIONES',
    )
  }

  const puntos = paradas.map((p) => puntoDe(p.sitio))
  const conOrigen = origen ? [origen, ...puntos] : puntos

  const ruta = await resolver(conOrigen, modo)
  registrarAnalitica(req, { tipo: 'INICIO_RUTA', entidadId: recorrido.id })

  const enSitiosMinutos = paradas.reduce((suma, p) => suma + (p.tiempoEstanciaMinutos ?? 0), 0)
  const totalMinutos = Math.round(ruta.duracionSegundos / 60) + enSitiosMinutos

  return aRespuesta(ruta, {
    modo,
    recorrido: { id: recorrido.id, slug: recorrido.slug, nombre: recorrido.nombre },
    desdeMiUbicacion: Boolean(origen),
    paradas: paradas.map((p) => ({
      orden: p.orden,
      estanciaMinutos: p.tiempoEstanciaMinutos,
      sitio: { id: p.sitio.id, slug: p.sitio.slug, nombre: p.sitio.nombre, ubicacion: puntoDe(p.sitio) },
    })),
    /// Lo que de verdad dura el plan: desplazarse más quedarse en cada parada.
    enSitiosMinutos,
    totalMinutos,
    totalTexto: duracionTexto(totalMinutos),
  })
}

/**
 * Ordena las paradas para que el paseo sea lo mas corto posible.
 *
 * Lo usa el planificador. Si ArcGIS esta disponible, es el quien resuelve la
 * secuencia con la red real; si no, se ordena con distancias en linea recta,
 * que para un casco urbano compacto da practicamente el mismo orden.
 */
export async function optimizar({ origen, sitioIds, modo }, req) {
  const sitios = await repositorio.sitiosPublicados(sitioIds)
  const ubicados = sitios.filter((s) => puntoDe(s))

  if (ubicados.length < 2) {
    throw new ErrorReglaDeNegocio(
      'Elige al menos dos sitios con ubicación en el mapa',
      { sitioIds: 'Se necesitan dos o más' },
      'PARADAS_INSUFICIENTES',
    )
  }

  const puntos = [origen, ...ubicados.map((s) => puntoDe(s))]
  let ruta = await resolver(puntos, modo, { optimizar: true })
  let secuencia = ruta.orden

  if (ruta.rutaAproximada) {
    // Sin ArcGIS, el orden lo resuelve el heuristico local. La estimacion que
    // trae `resolver` recorrio las paradas tal como llegaron —que es justo el
    // orden que se esta corrigiendo—, asi que hay que rehacerla sobre la
    // secuencia buena o la distancia no correspondera a lo que se devuelve.
    secuencia = ordenarPorCercania(puntos).orden
    ruta = {
      ...aproximar(
        secuencia.map((indice) => puntos[indice]),
        modo,
      ),
      rutaAproximada: true,
      aviso: ruta.aviso,
    }
  }

  const paradas = secuencia
    .filter((indice) => indice > 0 && ubicados[indice - 1])
    .map((indice, posicion) => ({
      orden: posicion + 1,
      sitio: {
        id: ubicados[indice - 1].id,
        slug: ubicados[indice - 1].slug,
        nombre: ubicados[indice - 1].nombre,
        ubicacion: puntoDe(ubicados[indice - 1]),
      },
    }))

  registrarAnalitica(req, { tipo: 'RECORRIDO_CREADO', entidadId: null })

  return aRespuesta(ruta, {
    modo,
    paradas,
    /// Los sitios sin coordenadas se dicen, no se descartan en silencio.
    sinUbicacion: sitios.filter((s) => !puntoDe(s)).map((s) => s.nombre),
  })
}

/**
 * Tiempos y distancias entre una lista de puntos.
 *
 * Es la pieza que el planificador necesita para asignar horas de llegada sin
 * pedir una ruta por cada par de paradas. Degrada a linea recta como todo lo
 * demas, y lo dice.
 *
 * @returns {Promise<{filas:Array<Array<{distanciaMetros:number, duracionSegundos:number}>>,
 *                    aproximada:boolean}>}
 */
export async function tiemposEntre(puntos, modo) {
  if (arcgis.disponible()) {
    try {
      return { filas: await arcgis.calcularMatriz(puntos, modo), aproximada: false }
    } catch (error) {
      logger.aviso(`Matriz de ArcGIS no disponible, se degrada: ${error.motivo ?? error.message}`)
    }
  }

  const filas = puntos.map((a) =>
    puntos.map((b) => {
      const metros = distanciaMetros(a, b) ?? 0
      return { distanciaMetros: metros, duracionSegundos: Math.round(metros / VELOCIDADES[modo]) }
    }),
  )

  return { filas, aproximada: true }
}

/** Matriz de tiempos y distancias entre sitios del inventario. */
export async function matriz({ sitioIds, modo }) {
  const sitios = await repositorio.sitiosPublicados(sitioIds)
  const ubicados = sitios.filter((s) => puntoDe(s))

  if (ubicados.length < 2) {
    throw new ErrorReglaDeNegocio(
      'Elige al menos dos sitios con ubicación en el mapa',
      { sitioIds: 'Se necesitan dos o más' },
      'PARADAS_INSUFICIENTES',
    )
  }

  const { filas, aproximada } = await tiemposEntre(
    ubicados.map((s) => puntoDe(s)),
    modo,
  )

  return {
    modo,
    rutaAproximada: aproximada,
    aviso: aproximada ? 'Tiempos estimados en línea recta' : null,
    sitios: ubicados.map((s) => ({ id: s.id, slug: s.slug, nombre: s.nombre })),
    filas,
  }
}

/**
 * El frontend confirma que el visitante llego.
 *
 * Cerrar el par `INICIO_RUTA` / `LLEGADA_RUTA` es lo que permite saber cuantas
 * de las rutas que se piden terminan en una visita de verdad.
 */
export async function confirmarLlegada({ sitioId, duracionSegundos }, req) {
  const sitio = await repositorio.sitioPublicado(sitioId)
  if (!sitio) throw new ErrorNoEncontrado('No encontramos ese sitio')

  registrarAnalitica(req, {
    tipo: 'LLEGADA_RUTA',
    entidadId: sitio.id,
    duracionSegundos: duracionSegundos ?? null,
  })

  return { registrado: true, mensaje: `Que disfrutes ${sitio.nombre}` }
}

/** Purga de la caché vencida. La llama la tarea diaria. */
export async function purgarCache() {
  const { count } = await repositorio.purgarCache()
  if (count) logger.info(`Caché de rutas: ${count} entrada(s) vencida(s) eliminadas`)
  return count
}
