/**
 * Cliente HTTP del portal.
 *
 * Un solo lugar donde se sabe dónde vive la API, cómo se envían las cookies y
 * qué forma tiene un error. Las vistas nunca llaman a `fetch`: llaman a
 * `api.obtener('/sitios')` y reciben datos o una excepción con un mensaje en
 * español listo para pintar.
 *
 * Dos decisiones que valen la pena explicar:
 *
 *  · **El error del servidor manda.** El backend devuelve
 *    `{error:{codigo, mensaje, detalles}}` con textos escritos para el
 *    ciudadano. Inventar aquí un «Error 422» sería tirar a la basura el
 *    trabajo del backend y empeorar el mensaje.
 *  · **Cancelar no es fallar.** Cada tecla del buscador aborta la petición
 *    anterior; eso no es un error que haya que mostrar, así que se marca aparte
 *    y quien llama lo ignora.
 */

import idDeSesion from './sesion-anonima.js'

const BASE = (import.meta.env?.VITE_API_URL ?? 'http://localhost:4000').replace(/\/$/, '')

/**
 * Token de acceso del panel.
 *
 * Vive en memoria y no en `localStorage` a propósito: un token que sobrevive al
 * cierre de la pestaña es un token que cualquier script inyectado puede leer y
 * llevarse. La sesión se recupera al arrancar con la cookie httpOnly de
 * refresco, que el navegador guarda y ningún script puede leer.
 */
let acceso = null

export const ponerAcceso = (token) => {
  acceso = token ?? null
}

export const hayAcceso = () => Boolean(acceso)

/**
 * Qué hacer cuando el servidor responde 401 en una llamada del panel: lo pone
 * el contexto de sesión, que es quien sabe refrescar y quien sabe redirigir al
 * acceso si el refresco tampoco sirve.
 */
let alExpirar = null

export const alExpirarLaSesion = (manejador) => {
  alExpirar = manejador
}

/** Error de la API, con el código y el detalle por campo que trae el servidor. */
export class ErrorApi extends Error {
  constructor(mensaje, { estado = 0, codigo = 'DESCONOCIDO', detalles = null } = {}) {
    super(mensaje)
    this.name = 'ErrorApi'
    this.estado = estado
    this.codigo = codigo
    /// Mapa `campo → texto`, para marcar los inputs del formulario.
    this.detalles = detalles
  }
}

/** Petición abortada por quien la lanzó. No se pinta. */
export const fueCancelada = (error) =>
  error?.name === 'AbortError' || error?.codigo === 'CANCELADA'

/** URL absoluta de la API para una ruta y sus parámetros. */
export function url(ruta, parametros) {
  const direccion = new URL(`${BASE}/api${ruta.startsWith('/') ? ruta : `/${ruta}`}`)

  for (const [clave, valor] of Object.entries(parametros ?? {})) {
    // Un filtro sin elegir no viaja: `?comuna=` no es «todas las comunas»,
    // es una comuna vacía, y el backend tendría que adivinar.
    if (valor === undefined || valor === null || valor === '') continue
    direccion.searchParams.set(clave, Array.isArray(valor) ? valor.join(',') : String(valor))
  }

  return direccion.toString()
}

/** URL absoluta de un archivo servido por la API (fotos, PDF, ICS). */
export const archivo = (ruta) =>
  !ruta || /^https?:\/\//.test(ruta) ? ruta : `${BASE}${ruta.startsWith('/') ? ruta : `/${ruta}`}`

/**
 * Resuelve una imagen del portal, venga de donde venga.
 *
 * Conviven dos orígenes y se distinguen por el prefijo: lo que empieza por
 * `/almacen` lo sirve la API —es el banco de multimedia— y el resto son
 * archivos estáticos del propio portal. Pasarlo todo por `archivo()`
 * rompería los segundos; no pasar nada, los primeros.
 *
 * Guardar la ruta y no la URL completa es lo que permite que el portal siga
 * funcionando al cambiar de dominio: una portada con `http://localhost:4000`
 * escrito en la base se rompe el día del despliegue.
 */
export const imagen = (ruta) =>
  ruta && String(ruta).startsWith(RUTA_ALMACEN) ? archivo(ruta) : ruta

/** Prefijo con el que la API publica los archivos subidos. */
export const RUTA_ALMACEN = '/almacen'

async function leerError(respuesta) {
  try {
    const cuerpo = await respuesta.json()
    const error = cuerpo?.error ?? {}
    return new ErrorApi(error.mensaje ?? mensajePorEstado(respuesta.status), {
      estado: respuesta.status,
      codigo: error.codigo ?? 'DESCONOCIDO',
      detalles: error.detalles ?? null,
    })
  } catch {
    /// Un 502 del proxy no devuelve JSON: la respuesta ni siquiera es nuestra.
    return new ErrorApi(mensajePorEstado(respuesta.status), { estado: respuesta.status })
  }
}

function mensajePorEstado(estado) {
  if (estado === 404) return 'No encontramos lo que buscas'
  if (estado === 401) return 'Tu sesión terminó. Vuelve a entrar'
  if (estado === 403) return 'No tienes permiso para hacer eso'
  if (estado === 503) return 'El portal está en mantenimiento. Vuelve en unos minutos'
  if (estado >= 500) return 'El servidor no pudo responder. Inténtalo de nuevo'
  return 'No se pudo completar la operación'
}

async function pedir(ruta, opcionesDeLlamada = {}) {
  const { metodo = 'GET', parametros, cuerpo, senal, formulario, reintentado = false } =
    opcionesDeLlamada

  const opciones = {
    method: metodo,
    /// Las cookies del panel (refresco httpOnly) viajan en todas las llamadas.
    credentials: 'include',
    signal: senal,
    headers: {},
  }

  if (acceso) opciones.headers.Authorization = `Bearer ${acceso}`

  // Identificador anónimo de la visita. Va en todas las peticiones y no sólo
  // en las que registran analítica, porque quien cuenta es el servidor: la
  // vista de una ficha la anota él al servirla, no el navegador al pedirla.
  const sesion = idDeSesion()
  if (sesion) opciones.headers['x-sesion'] = sesion

  if (formulario) {
    // El navegador pone el `Content-Type` con el `boundary` del multipart:
    // ponerlo a mano rompe la subida.
    opciones.body = formulario
  } else if (cuerpo !== undefined) {
    opciones.headers['Content-Type'] = 'application/json'
    opciones.body = JSON.stringify(cuerpo)
  }

  let respuesta
  try {
    respuesta = await fetch(url(ruta, parametros), opciones)
  } catch (error) {
    if (error?.name === 'AbortError') throw error
    throw new ErrorApi('No hay conexión con el portal. Revisa tu red', { codigo: 'SIN_RED' })
  }

  // Un 401 con sesión abierta suele ser un token de acceso vencido, no una
  // credencial mala: se refresca una vez y se repite la llamada. El intento se
  // marca para que un refresco que también falle no entre en bucle.
  if (respuesta.status === 401 && acceso && !reintentado && alExpirar) {
    const renovado = await alExpirar()
    if (renovado) return pedir(ruta, { ...opcionesDeLlamada, reintentado: true })
  }

  if (!respuesta.ok) throw await leerError(respuesta)

  /// 204: la analítica y algunos borrados no devuelven cuerpo.
  if (respuesta.status === 204) return null

  const tipo = respuesta.headers.get('content-type') ?? ''
  if (!tipo.includes('application/json')) return respuesta

  return respuesta.json()
}

export const api = {
  obtener: (ruta, parametros, senal) => pedir(ruta, { parametros, senal }),
  crear: (ruta, cuerpo, senal) => pedir(ruta, { metodo: 'POST', cuerpo, senal }),
  enviar: (ruta, formulario, senal) => pedir(ruta, { metodo: 'POST', formulario, senal }),
  reemplazar: (ruta, cuerpo, senal) => pedir(ruta, { metodo: 'PUT', cuerpo, senal }),
  modificar: (ruta, cuerpo, senal) => pedir(ruta, { metodo: 'PATCH', cuerpo, senal }),
  borrar: (ruta, senal) => pedir(ruta, { metodo: 'DELETE', senal }),
  url,
  archivo,
  imagen,
  ponerAcceso,
  hayAcceso,
  alExpirarLaSesion,
}

export default api
