/**
 * Registro de analitica.
 *
 * Dos reglas que vienen del diseno y no se negocian:
 *
 *  1. Nunca se guarda IP ni nada que identifique a una persona. El `sesionId`
 *     es un identificador anonimo que genera el propio frontend.
 *  2. El registro no bloquea la respuesta. Si la escritura falla, el visitante
 *     igual ve su ficha: la estadistica es util, pero no es el servicio.
 */

import logger from '../../shared/lib/logger.js'
import * as repositorio from './analitica.repository.js'

/** Deduce el dispositivo del user-agent. Sirve para el reparto móvil/escritorio. */
export function dispositivoDe(userAgent = '') {
  const ua = String(userAgent).toLowerCase()
  if (/ipad|tablet|playbook|silk|(android(?!.*mobile))/.test(ua)) return 'TABLETA'
  if (/mobi|iphone|ipod|android|blackberry|iemobile|opera mini/.test(ua)) return 'MOVIL'
  return 'ESCRITORIO'
}

/**
 * Registra un evento sin hacer esperar a nadie.
 *
 * @param {{tipo:string, entidadId?:number|null, termino?:string|null,
 *          sesionId?:string|null, dispositivo?:string|null,
 *          procedencia?:string|null, duracionSegundos?:number|null}} evento
 */
export function registrar(evento) {
  const datos = {
    tipo: evento.tipo,
    entidadId: evento.entidadId ?? null,
    termino: evento.termino ? String(evento.termino).slice(0, 160) : null,
    sesionId: evento.sesionId ? String(evento.sesionId).slice(0, 60) : null,
    dispositivo: evento.dispositivo ?? null,
    procedencia: evento.procedencia ?? null,
    duracionSegundos: evento.duracionSegundos ?? null,
  }

  /// Deliberadamente sin await: la promesa se deja correr y se atrapa el fallo.
  repositorio.crear(datos).catch((error) => {
    logger.depuracion('No se pudo registrar la analítica', {
      tipo: datos.tipo,
      detalle: error.message,
    })
  })
}

/**
 * Version que toma el dispositivo y la sesion de la peticion.
 * El frontend manda su identificador anonimo en la cabecera `x-sesion`.
 */
export function registrarDesde(req, evento) {
  registrar({
    ...evento,
    sesionId: evento.sesionId ?? req.get('x-sesion') ?? null,
    dispositivo: evento.dispositivo ?? dispositivoDe(req.get('user-agent')),
  })
}

/** Instante de hace `dias` días, para acotar las consultas agregadas. */
const desdeHace = (dias) => new Date(Date.now() - dias * 24 * 60 * 60 * 1000)

/**
 * Terminos mas buscados con resultado.
 * @returns {Promise<Array<{termino:string, total:number}>>}
 */
export async function terminosPopulares(dias = 30, limite = 8) {
  const filas = await repositorio.terminosMasBuscados('BUSQUEDA', desdeHace(dias), limite)
  return filas.map((f) => ({ termino: f.termino, total: f._count.termino }))
}

/**
 * Terminos que no encontraron nada.
 *
 * Es la lista que el panel usa para descubrir que falta en el inventario: si
 * treinta personas buscaron «piscina municipal» y no hay ficha, el hueco no es
 * del buscador.
 */
export async function terminosSinResultado(dias = 30, limite = 20) {
  const filas = await repositorio.terminosMasBuscados(
    'BUSQUEDA_SIN_RESULTADO',
    desdeHace(dias),
    limite,
  )
  return filas.map((f) => ({ termino: f.termino, total: f._count.termino }))
}

/** Entidades mas vistas de un tipo, con su conteo. */
export async function masVistos(tipo, dias = 30, limite = 8) {
  const filas = await repositorio.masVistos(tipo, desdeHace(dias), limite)
  return filas.map((f) => ({ entidadId: f.entidadId, total: f._count.entidadId }))
}
