/**
 * Cliente de ArcGIS.
 *
 * Es el unico archivo que conoce la clave y el unico que habla con el servicio
 * externo. Todo lo que sale de aqui ya viene normalizado a la forma que usa el
 * portal —`{geometria, distanciaMetros, duracionSegundos, indicaciones}`—, de
 * modo que cambiar de proveedor de rutas no obliga a tocar el service ni el
 * frontend.
 *
 * La clave nunca viaja al cliente: el backend es el proxy, y lo que el
 * navegador recibe es la respuesta ya traducida.
 */

import config from '../../config/index.js'
import logger from '../../shared/lib/logger.js'
import { ErrorServicioExterno } from '../../shared/errors/index.js'

/** Segundos que se espera al servicio antes de darlo por caido. */
export const TIEMPO_MAXIMO_MS = 8000

/**
 * Parametros de red por modo de desplazamiento.
 *
 * Se usan los atributos clasicos del servicio mundial de rutas, que funcionan
 * sin pedir antes la definicion de los «travel modes» a otro servicio. La
 * bicicleta no tiene atributo propio: se calcula sobre la red peatonal a
 * 15 km/h, que es lo mas parecido a pedalear por ciudad y no manda al ciclista
 * por vias de alta velocidad. Si el municipio contrata un modo de bicicleta
 * propio, se cambia aqui y en ningun otro sitio.
 */
export const MODOS = {
  PIE: {
    impedanceAttributeName: 'WalkTime',
    restrictionAttributeNames: 'Walking',
    attributeParameterValues: JSON.stringify([
      { attributeName: 'WalkTime', parameterName: 'Walking Speed (km/h)', value: 4.5 },
    ]),
  },
  BICICLETA: {
    impedanceAttributeName: 'WalkTime',
    restrictionAttributeNames: 'Walking',
    attributeParameterValues: JSON.stringify([
      { attributeName: 'WalkTime', parameterName: 'Walking Speed (km/h)', value: 15 },
    ]),
  },
  VEHICULO: {
    impedanceAttributeName: 'TravelTime',
    restrictionAttributeNames: 'Driving an Automobile,Through Traffic Prohibited',
  },
}

/** ¿Hay clave configurada? Sin ella el service degrada sin ni siquiera salir. */
export const disponible = () => config.arcgis.habilitado

const OAUTH_TOKEN = 'https://www.arcgis.com/sharing/rest/oauth2/token'

/**
 * Token para autenticar contra ArcGIS.
 *
 * Dos formas posibles, igual que en Turismo-Arcgis (de donde sale esta app):
 * una API key de larga duración pegada en el .env, o un client_id/secret de
 * aplicación con los que este backend pide su propio token OAuth y lo renueva
 * solo. Con API key no hace falta pedir nada; se usa directo.
 */
let cacheToken = null
let cacheTokenExpira = 0

async function obtenerToken() {
  if (config.arcgis.apiKey) return config.arcgis.apiKey

  // Margen de 5 min para no usar un token a punto de vencer.
  if (cacheToken && Date.now() < cacheTokenExpira - 5 * 60 * 1000) return cacheToken

  const cuerpo = {
    client_id: config.arcgis.clientId,
    client_secret: config.arcgis.clientSecret,
    grant_type: 'client_credentials',
    expiration: '20160', // 2 semanas, el máximo permitido
    f: 'json',
  }
  // Vincula el token al mismo referer con el que se usará después.
  if (config.arcgis.referer) cuerpo.referer = config.arcgis.referer

  const respuesta = await fetch(OAUTH_TOKEN, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(cuerpo),
  })
  const datos = await respuesta.json().catch(() => ({}))
  if (!respuesta.ok || datos.error || !datos.access_token) {
    const detalle = datos.error?.message || datos.error_description || `HTTP ${respuesta.status}`
    throw new ErrorServicioExterno('ArcGIS', `no se pudo obtener el token OAuth: ${detalle}`)
  }

  cacheToken = datos.access_token
  cacheTokenExpira = Date.now() + (Number(datos.expires_in) || 3600) * 1000
  return cacheToken
}

/** Invalida el token cacheado para forzar su renovación en el próximo intento. */
function descartarToken() {
  cacheToken = null
  cacheTokenExpira = 0
}

/**
 * Token para el basemap vectorial de ArcGIS que dibuja el mapa de navegación
 * en vivo (MapLibre, en el cliente). Reutiliza el mismo token de aplicación
 * del ruteo —API key u OAuth— en vez de pedir uno aparte: son las mismas
 * credenciales, y con OAuth cada token de más es una petición de más al
 * servicio de ArcGIS.
 *
 * Con API key no hay vencimiento propio que consultar, así que se informa un
 * horizonte prudente (un día) para que el cliente lo renueve solo; con OAuth
 * se informa el vencimiento real del token cacheado.
 */
export async function obtenerTokenBasemap() {
  const token = await obtenerToken()
  const expiraEn = config.arcgis.apiKey ? Date.now() + 24 * 60 * 60 * 1000 : cacheTokenExpira
  return { token, expiraEn }
}

/**
 * Paradas como conjunto de entidades.
 *
 * Se manda asi, y no como la lista corta `x,y;x,y`, para poder nombrar cada
 * parada con su indice: cuando se pide optimizar, la respuesta trae los
 * nombres en el orden resuelto, y con indices se sabe a que sitio corresponde
 * cada uno. Con los nombres automaticos («Location 1») no se sabria.
 *
 * ArcGIS espera `x,y`: longitud primero.
 */
const aParadas = (puntos) =>
  JSON.stringify({
    features: puntos.map((punto, indice) => ({
      attributes: { Name: String(indice) },
      geometry: { x: punto.lng, y: punto.lat },
    })),
  })

/**
 * Llama al servicio y devuelve el JSON.
 *
 * ArcGIS responde 200 con un objeto `error` dentro cuando algo falla, asi que
 * no basta con mirar el codigo HTTP.
 */
async function pedir(url, parametros, reintentar = true) {
  const cuerpo = new URLSearchParams({
    f: 'json',
    token: await obtenerToken(),
    ...parametros,
  })

  const cabeceras = { 'Content-Type': 'application/x-www-form-urlencoded' }
  // Referer obligatorio cuando el token es OAuth: el servicio lo compara
  // contra el registrado en las credenciales. Node no lo manda solo.
  if (config.arcgis.referer && !config.arcgis.apiKey) cabeceras.Referer = config.arcgis.referer

  const control = new AbortController()
  const reloj = setTimeout(() => control.abort(), TIEMPO_MAXIMO_MS)

  try {
    const respuesta = await fetch(url, {
      method: 'POST',
      headers: cabeceras,
      body: cuerpo,
      signal: control.signal,
    })

    if (!respuesta.ok) {
      throw new ErrorServicioExterno('ArcGIS', `respondió ${respuesta.status}`)
    }

    const datos = await respuesta.json()
    if (datos.error) {
      // Token vencido o revocado: con OAuth se descarta y se reintenta una
      // vez con uno nuevo, en vez de fallarle al visitante de una.
      const mensajeError = String(datos.error.message ?? '')
      if (reintentar && !config.arcgis.apiKey && /token/i.test(mensajeError)) {
        descartarToken()
        return pedir(url, parametros, false)
      }
      throw new ErrorServicioExterno('ArcGIS', `rechazó la consulta: ${mensajeError || 'sin detalle'}`)
    }

    return datos
  } catch (error) {
    if (error.name === 'AbortError') {
      throw new ErrorServicioExterno('ArcGIS', `agotó los ${TIEMPO_MAXIMO_MS / 1000} s de espera`)
    }
    throw error instanceof ErrorServicioExterno
      ? error
      : new ErrorServicioExterno('ArcGIS', error.message, error)
  } finally {
    clearTimeout(reloj)
  }
}

/** Maniobra en la forma corta que pinta el frontend. */
const MANIOBRAS = {
  esriDMTStraight: 'seguir',
  esriDMTTurnLeft: 'izquierda',
  esriDMTTurnRight: 'derecha',
  esriDMTSharpLeft: 'izquierda',
  esriDMTSharpRight: 'derecha',
  esriDMTBearLeft: 'izquierda',
  esriDMTBearRight: 'derecha',
  esriDMTUTurn: 'vuelta-en-u',
  esriDMTDepart: 'salida',
  esriDMTStop: 'llegada',
  esriDMTRoundabout: 'glorieta',
}

const maniobraDe = (tipo) => MANIOBRAS[tipo] ?? 'seguir'

/**
 * Traduce la respuesta cruda a la forma del portal.
 *
 * ArcGIS devuelve millas y minutos; el portal habla en metros y segundos, que
 * es lo que el frontend sabe pintar.
 */
function normalizar(datos) {
  const ruta = datos.routes?.features?.[0]
  if (!ruta) throw new ErrorServicioExterno('ArcGIS', 'no devolvió ninguna ruta')

  const atributos = ruta.attributes ?? {}
  const pasos = datos.directions?.[0]?.features ?? []

  return {
    /// [[lng, lat], …] en WGS 84, listo para pintar sobre el mapa.
    geometria: ruta.geometry?.paths?.[0] ?? [],
    distanciaMetros: Math.round(millasAMetros(atributos.Total_Miles ?? atributos.Total_Length ?? 0)),
    duracionSegundos: Math.round((atributos.Total_TravelTime ?? atributos.Total_Time ?? 0) * 60),
    indicaciones: pasos
      .filter((paso) => paso.attributes?.text)
      .map((paso) => ({
        texto: paso.attributes.text,
        distancia: Math.round(millasAMetros(paso.attributes.length ?? 0)),
        duracionSegundos: Math.round((paso.attributes.time ?? 0) * 60),
        maniobra: maniobraDe(paso.attributes.maneuverType),
      })),
    /// Índices de las paradas en el orden en que ArcGIS las visitó: es lo que
    /// el optimizador necesita para reordenar la lista de sitios.
    orden: (datos.stops?.features ?? [])
      .map((p) => p.attributes ?? {})
      .sort((a, b) => (a.Sequence ?? 0) - (b.Sequence ?? 0))
      .map((a) => Number(a.Name))
      .filter(Number.isInteger),
  }
}

const millasAMetros = (millas) => Number(millas) * 1609.344

/**
 * Calcula una ruta entre dos o mas puntos.
 *
 * @param {Array<{lat:number, lng:number}>} puntos En el orden de visita.
 * @param {'PIE'|'BICICLETA'|'VEHICULO'} modo
 * @param {{optimizar?:boolean}} [opciones] `optimizar` deja que ArcGIS reordene
 *   las paradas. Se preserva la primera —es donde esta el visitante— pero no
 *   la ultima: quien planifica un paseo no exige terminar en un sitio concreto,
 *   y fijarlo alargaria el recorrido sin motivo.
 */
export async function calcularRuta(puntos, modo, { optimizar = false } = {}) {
  if (!disponible()) throw new ErrorServicioExterno('ArcGIS', 'no está configurado')

  const datos = await pedir(`${config.arcgis.urlRutas}/solve`, {
    stops: aParadas(puntos),
    returnRoutes: 'true',
    returnDirections: 'true',
    returnStops: 'true',
    directionsLanguage: 'es',
    directionsLengthUnits: 'esriNAUMeters',
    outSR: '4326',
    ...(optimizar
      ? { findBestSequence: 'true', preserveFirstStop: 'true', preserveLastStop: 'false' }
      : {}),
    ...MODOS[modo],
  })

  logger.depuracion(`Ruta resuelta por ArcGIS · ${puntos.length} paradas · ${modo}`)
  return normalizar(datos)
}

/**
 * Matriz de tiempos y distancias entre puntos.
 *
 * @returns {Promise<Array<Array<{distanciaMetros:number, duracionSegundos:number}>>>}
 *   Fila por origen, columna por destino.
 */
export async function calcularMatriz(puntos, modo) {
  if (!disponible()) throw new ErrorServicioExterno('ArcGIS', 'no está configurado')

  const lista = JSON.stringify({
    features: puntos.map((punto, indice) => ({
      attributes: { Name: String(indice) },
      geometry: { x: punto.lng, y: punto.lat },
    })),
  })

  const datos = await pedir(`${config.arcgis.urlMatriz}/solveODCostMatrix`, {
    origins: lista,
    destinations: lista,
    outputType: 'esriNAODOutputStraightLines',
    defaultTargetDestinationCount: String(puntos.length),
    impedanceAttributeName: MODOS[modo].impedanceAttributeName,
    accumulateAttributeNames: 'Miles,Kilometers',
    ...(MODOS[modo].restrictionAttributeNames
      ? { restrictionAttributeNames: MODOS[modo].restrictionAttributeNames }
      : {}),
  })

  return normalizarMatriz(datos, puntos.length)
}

/** La matriz vuelve como lista de pares; aquí se rearma en filas y columnas. */
function normalizarMatriz(datos, total) {
  const filas = Array.from({ length: total }, () =>
    Array.from({ length: total }, () => ({ distanciaMetros: 0, duracionSegundos: 0 })),
  )

  for (const par of datos.odLines?.features ?? []) {
    const atributos = par.attributes ?? {}
    const origen = Number(atributos.OriginOID ?? atributos.OriginID) - 1
    const destino = Number(atributos.DestinationOID ?? atributos.DestinationID) - 1
    if (!Number.isInteger(origen) || !Number.isInteger(destino)) continue
    if (!filas[origen]?.[destino]) continue

    filas[origen][destino] = {
      distanciaMetros: Math.round((atributos.Total_Kilometers ?? 0) * 1000),
      duracionSegundos: Math.round((atributos.Total_Time ?? atributos.Total_WalkTime ?? 0) * 60),
    }
  }

  return filas
}
