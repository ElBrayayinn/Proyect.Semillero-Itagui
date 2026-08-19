/**
 * Limites de peticiones.
 *
 * El login es el unico limite que exige el diseno con numero: cinco intentos
 * por IP cada quince minutos. Los demas protegen los formularios publicos y el
 * proxy de ArcGIS, que gasta creditos de verdad.
 */

import rateLimit from 'express-rate-limit'

import config from '../../config/index.js'
import { ErrorDemasiadasPeticiones } from '../errors/index.js'

const MINUTO = 60 * 1000

function crear({ ventanaMs, maximo, mensaje, porSesion = false, saltarExitosas = false }) {
  return rateLimit({
    windowMs: ventanaMs,
    limit: maximo,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    skipSuccessfulRequests: saltarExitosas,
    /// En desarrollo estorba mas de lo que ayuda.
    skip: () => config.entorno === 'test',
    keyGenerator: porSesion
      ? (req) => req.get('x-sesion') || req.ip
      : undefined,
    handler: (_req, _res, next) => next(new ErrorDemasiadasPeticiones(mensaje)),
  })
}

/** Techo general de la API para que un cliente roto no tumbe el servicio. */
export const limiteGeneral = crear({
  ventanaMs: 15 * MINUTO,
  maximo: 600,
  mensaje: 'Demasiadas peticiones. Espera un momento e inténtalo de nuevo',
})

/** Login: 5 intentos fallidos por IP cada 15 minutos. */
export const limiteLogin = crear({
  ventanaMs: 15 * MINUTO,
  maximo: 5,
  saltarExitosas: true,
  mensaje: 'Demasiados intentos fallidos. Espera 15 minutos antes de volver a intentarlo',
})

/**
 * Consulta del estado de un tramite.
 *
 * El radicado es correlativo y por tanto adivinable, asi que la consulta
 * ademas pide el correo del solicitante. Este limite es la segunda barrera:
 * sin el, probar pares radicado-correo saldria gratis.
 */
export const limiteConsulta = crear({
  ventanaMs: 15 * MINUTO,
  maximo: 20,
  mensaje: 'Demasiadas consultas desde este equipo. Espera unos minutos',
})

/** Recuperacion de contrasena: evita usar el portal como maquina de correos. */
export const limiteRecuperacion = crear({
  ventanaMs: 60 * MINUTO,
  maximo: 5,
  mensaje: 'Ya solicitaste varios enlaces de recuperación. Revisa tu correo',
})

/** Formularios ciudadanos: solicitudes, PQRS, reseñas, aportes, boletín. */
export const limiteFormulario = crear({
  ventanaMs: 60 * MINUTO,
  maximo: 10,
  mensaje: 'Recibimos varios envíos desde este equipo. Inténtalo más tarde',
})

/** Rutas de ArcGIS: 30 por sesión y hora, como pide el diseño. */
export const limiteRutas = crear({
  ventanaMs: 60 * MINUTO,
  maximo: 30,
  porSesion: true,
  mensaje: 'Alcanzaste el máximo de rutas por hora. Inténtalo más tarde',
})
