/**
 * Boletin semanal.
 *
 * Dos decisiones que no son evidentes:
 *
 * · **Suscribirse siempre responde lo mismo.** Si el correo ya estaba, la
 *   respuesta es idéntica a la de un alta nueva. Contestar «ese correo ya está
 *   suscrito» convertiría el formulario en un oráculo para averiguar si una
 *   persona concreta lee el boletín del municipio, y eso es un dato personal.
 *
 * · **La baja es de un clic.** El enlace del correo la ejecuta directamente,
 *   sin pedir confirmación ni sesión: el token de 32 bytes ya identifica al
 *   suscriptor, y poner una pantalla intermedia solo consigue que la gente
 *   marque el correo como spam en vez de darse de baja.
 */

import { ErrorNoEncontrado } from '../../shared/errors/index.js'
import { tokenAleatorio } from '../../shared/lib/jwt.js'
import { enviarPlantilla } from '../../shared/lib/correo.js'
import { bienvenidaBoletin } from '../../shared/lib/plantillas-correo.js'
import logger from '../../shared/lib/logger.js'
import * as repositorio from './boletin.repository.js'

const RESPUESTA_ALTA = {
  mensaje: 'Listo. Te llegará el boletín cada lunes por la mañana.',
}

/**
 * Da de alta un correo en el boletín.
 * @param {{correo:string, sitioWeb?:string}} datos
 * @returns {Promise<{mensaje:string}>} Siempre la misma respuesta.
 */
export async function suscribir({ correo, sitioWeb }) {
  /// El campo trampa venía lleno: es un robot. Se responde bien y no se guarda.
  if (sitioWeb) return RESPUESTA_ALTA

  const existente = await repositorio.porCorreo(correo)

  if (existente?.activo) return RESPUESTA_ALTA

  const tokenBaja = tokenAleatorio()
  const suscriptor = existente
    ? await repositorio.reactivar({ id: existente.id, tokenBaja })
    : await repositorio.crear({ correo, tokenBaja })

  // El correo de bienvenida no puede tumbar el alta: si el servidor de correo
  // está caído, la suscripción ya quedó guardada y es lo que importa.
  try {
    await enviarPlantilla(suscriptor.correo, bienvenidaBoletin({ tokenBaja }))
  } catch (error) {
    logger.error({ error }, 'No se pudo enviar la bienvenida del boletín')
  }

  return RESPUESTA_ALTA
}

/**
 * Baja por token.
 * @param {string} token
 * @returns {Promise<{correo:string, yaEstaba:boolean}>}
 */
export async function darDeBaja(token) {
  const suscriptor = await repositorio.porToken(token)
  if (!suscriptor) {
    throw new ErrorNoEncontrado('Ese enlace de baja no es válido o ya se usó')
  }

  if (!suscriptor.activo) return { correo: suscriptor.correo, yaEstaba: true }

  await repositorio.darDeBaja(suscriptor.id)
  return { correo: suscriptor.correo, yaEstaba: false }
}

/** Destinatarios del envío semanal, para el programador. */
export const destinatarios = () => repositorio.activos()
