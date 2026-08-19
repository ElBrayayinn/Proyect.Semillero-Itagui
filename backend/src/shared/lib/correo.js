/**
 * Envio de correo transaccional.
 *
 * Sin SMTP configurado el correo no se pierde: se imprime en consola con su
 * asunto y su destinatario, para poder desarrollar y probar los flujos de
 * radicacion sin un servidor de correo.
 *
 * Un correo que falla nunca tumba la operacion que lo disparo. Radicar una
 * PQRS y no poder avisar por correo sigue siendo una PQRS radicada: el fallo
 * queda en el log y el ciudadano ya tiene su radicado en pantalla.
 */

import nodemailer from 'nodemailer'

import config from '../../config/index.js'
import logger from './logger.js'

let transporte = null

function obtenerTransporte() {
  if (!config.correo.habilitado) return null
  if (transporte) return transporte

  transporte = nodemailer.createTransport({
    host: config.correo.host,
    port: config.correo.puerto,
    secure: config.correo.seguro,
    auth: config.correo.usuario
      ? { user: config.correo.usuario, pass: config.correo.contrasena }
      : undefined,
  })
  return transporte
}

/**
 * Envia un correo. Devuelve `{enviado, motivo}` en vez de lanzar.
 *
 * @param {{para:string, asunto:string, html:string, texto?:string,
 *          responderA?:string}} mensaje
 */
export async function enviarCorreo({ para, asunto, html, texto, responderA }) {
  if (!config.correo.habilitado) {
    logger.info(`[correo simulado] «${asunto}» → ${para}`)
    logger.depuracion(texto ?? '')

    // Los enlaces van en el `href` de los botones, así que la versión en texto
    // plano los pierde. Sin SMTP eso dejaba sin salida a las invitaciones y a
    // los restablecimientos de contraseña en desarrollo: el correo se
    // «enviaba» y el enlace no aparecía en ninguna parte.
    const enlaces = [...String(html ?? '').matchAll(/href="([^"]+)"/g)].map((m) => m[1])
    for (const enlace of enlaces) logger.info(`[correo simulado] enlace → ${enlace}`)

    return { enviado: false, motivo: 'SMTP no configurado' }
  }

  try {
    await obtenerTransporte().sendMail({
      from: config.correo.remitente,
      to: para,
      subject: asunto,
      html,
      text: texto,
      replyTo: responderA,
    })
    logger.info(`Correo enviado: «${asunto}» → ${para}`)
    return { enviado: true, motivo: null }
  } catch (error) {
    logger.error(`No se pudo enviar «${asunto}» a ${para}`, { detalle: error.message })
    return { enviado: false, motivo: error.message }
  }
}

/**
 * Atajo para las plantillas: reciben sus datos y devuelven `{asunto, html, texto}`.
 *
 * @param {string} para
 * @param {{asunto:string, html:string, texto:string}} plantilla
 */
export const enviarPlantilla = (para, plantilla) => enviarCorreo({ para, ...plantilla })

/** Comprueba la conexion SMTP al arrancar, sin bloquear el arranque. */
export async function verificarCorreo() {
  if (!config.correo.habilitado) {
    logger.aviso('SMTP sin configurar: los correos se imprimirán en consola')
    return false
  }
  try {
    await obtenerTransporte().verify()
    logger.info(`SMTP listo en ${config.correo.host}`)
    return true
  } catch (error) {
    logger.aviso(`SMTP no responde (${error.message}); los correos se registrarán en el log`)
    return false
  }
}
