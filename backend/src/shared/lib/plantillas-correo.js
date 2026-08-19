/**
 * Plantillas de los correos transaccionales.
 *
 * Comparten la identidad del portal: verde institucional #009f47, azul #0078dc
 * y la tinta #14181c del manual de marca, los mismos tokens que usa el
 * frontend. Se escriben con estilos en linea porque los clientes de correo
 * ignoran las hojas de estilo, y cada una devuelve tambien su version en texto
 * plano para quien lee sin HTML.
 */

import config from '../../config/index.js'
import { formatoLargo } from '../utils/fechas.js'

const VERDE = '#009f47'
const TINTA = '#14181c'
const APAGADO = '#6b7783'
const FONDO = '#fafaf8'
const LINEA = '#e6e6e0'

const PORTAL = 'Turismo Itagüí'
const DEPENDENCIA = 'Secretaría de Desarrollo Económico · Alcaldía de Itagüí'

/** Quita etiquetas para armar la version en texto plano. */
const aTexto = (html) =>
  html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|h1|h2|h3|li|tr)>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/[ \t]{2,}/g, ' ')
    .trim()

/** Botón de acción. */
const boton = (texto, url) => `
  <a href="${url}" style="display:inline-block;background:${VERDE};color:#ffffff;
     text-decoration:none;font-weight:600;font-size:15px;padding:13px 26px;
     border-radius:10px;">${texto}</a>`

/** Recuadro para destacar un radicado o un dato clave. */
const recuadro = (etiqueta, valor) => `
  <table role="presentation" width="100%" style="margin:20px 0;border-collapse:collapse;">
    <tr><td style="background:${FONDO};border:1px solid ${LINEA};border-radius:12px;padding:18px 20px;">
      <div style="font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:${APAGADO};">
        ${etiqueta}
      </div>
      <div style="font-size:24px;font-weight:700;color:${TINTA};margin-top:6px;
                  font-family:ui-monospace,SFMono-Regular,Menlo,monospace;">${valor}</div>
    </td></tr>
  </table>`

/** Envoltura comun: cabecera, cuerpo y pie institucional. */
function envoltura(titulo, cuerpo) {
  return `<!doctype html>
<html lang="es"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${titulo}</title></head>
<body style="margin:0;padding:24px 12px;background:${FONDO};
   font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;
   color:${TINTA};">
  <table role="presentation" width="100%" style="max-width:560px;margin:0 auto;
     border-collapse:collapse;background:#ffffff;border:1px solid ${LINEA};border-radius:16px;
     overflow:hidden;">
    <tr><td style="background:${VERDE};padding:22px 28px;">
      <div style="color:#ffffff;font-size:18px;font-weight:700;letter-spacing:-.01em;">${PORTAL}</div>
      <div style="color:rgba(255,255,255,.85);font-size:12px;margin-top:2px;">${DEPENDENCIA}</div>
    </td></tr>
    <tr><td style="padding:30px 28px;">
      <h1 style="margin:0 0 14px;font-size:21px;line-height:1.3;color:${TINTA};">${titulo}</h1>
      <div style="font-size:15px;line-height:1.65;color:${TINTA};">${cuerpo}</div>
    </td></tr>
    <tr><td style="padding:20px 28px;border-top:1px solid ${LINEA};font-size:12px;
       line-height:1.6;color:${APAGADO};">
      Este mensaje se generó automáticamente; no respondas a esta dirección.<br>
      <a href="${config.urlPortal}" style="color:${VERDE};text-decoration:none;">${config.urlPortal}</a>
    </td></tr>
  </table>
</body></html>`
}

/** Arma `{asunto, html, texto}` a partir del cuerpo. */
const componer = (asunto, titulo, cuerpo) => {
  const html = envoltura(titulo, cuerpo)
  return { asunto, html, texto: aTexto(cuerpo) }
}

// --- Tramites ciudadanos --------------------------------------------------

/** Acuse de la solicitud de registro en el inventario. */
export const solicitudRadicada = ({ nombre, radicado, nombreSitio, fechaLimite }) =>
  componer(
    `Radicamos tu solicitud ${radicado}`,
    'Recibimos tu solicitud de registro',
    `<p>Hola ${nombre}:</p>
     <p>Registramos la solicitud para incluir <strong>${nombreSitio}</strong> en el inventario
     turístico de Itagüí. Guarda este radicado: con él puedes consultar el estado en
     cualquier momento, sin necesidad de crear una cuenta.</p>
     ${recuadro('Radicado', radicado)}
     <p>Un verificador revisará la información y, si hace falta, agendará una visita.
     Tenemos hasta el <strong>${formatoLargo(fechaLimite)}</strong> para darte una respuesta.</p>
     <p>${boton('Consultar el estado', `${config.urlPortal}/consulta?radicado=${radicado}`)}</p>`,
  )

/** Aprobacion: el sitio queda creado como borrador para que un editor lo complete. */
export const solicitudAprobada = ({ nombre, radicado, nombreSitio }) =>
  componer(
    `Aprobamos tu solicitud ${radicado}`,
    '¡Tu sitio fue aprobado!',
    `<p>Hola ${nombre}:</p>
     <p>Verificamos la información de <strong>${nombreSitio}</strong> y la solicitud
     <strong>${radicado}</strong> quedó aprobada. El equipo de contenidos está preparando la
     ficha con fotografías y textos; te avisaremos cuando esté publicada en el portal.</p>
     <p>${boton('Ver el portal', config.urlPortal)}</p>`,
  )

export const solicitudRechazada = ({ nombre, radicado, nombreSitio, motivo }) =>
  componer(
    `Resultado de tu solicitud ${radicado}`,
    'No pudimos aprobar tu solicitud',
    `<p>Hola ${nombre}:</p>
     <p>Revisamos la solicitud <strong>${radicado}</strong> para <strong>${nombreSitio}</strong>
     y no fue posible aprobarla por esta razón:</p>
     <p style="background:${FONDO};border-left:3px solid ${VERDE};padding:14px 16px;
        border-radius:0 8px 8px 0;">${motivo}</p>
     <p>Puedes corregir lo señalado y volver a radicar cuando quieras.</p>
     <p>${boton('Registrar de nuevo', `${config.urlPortal}/registrar`)}</p>`,
  )

export const solicitudCorreccion = ({ nombre, radicado, nombreSitio, observacion }) =>
  componer(
    `Necesitamos un ajuste en tu solicitud ${radicado}`,
    'Necesitamos que corrijas un dato',
    `<p>Hola ${nombre}:</p>
     <p>Para continuar con la solicitud <strong>${radicado}</strong> de
     <strong>${nombreSitio}</strong> necesitamos lo siguiente:</p>
     <p style="background:${FONDO};border-left:3px solid ${VERDE};padding:14px 16px;
        border-radius:0 8px 8px 0;">${observacion}</p>
     <p>Responde a <a href="mailto:turismo@itagui.gov.co" style="color:${VERDE};">turismo@itagui.gov.co</a>
     citando el radicado y retomamos el trámite.</p>`,
  )

/** Acuse de PQRS, con el plazo de ley que le corresponde. */
export const pqrsRadicada = ({ nombre, radicado, tipo, fechaLimite, diasPlazo }) =>
  componer(
    `Radicamos tu ${tipo.toLowerCase()} ${radicado}`,
    'Recibimos tu solicitud',
    `<p>Hola ${nombre}:</p>
     <p>Tu ${tipo.toLowerCase()} quedó radicada. Guarda este número para consultar el estado.</p>
     ${recuadro('Radicado', radicado)}
     <p>Conforme a la Ley 1755 de 2015, responderemos dentro de <strong>${diasPlazo} días
     hábiles</strong>, es decir, a más tardar el <strong>${formatoLargo(fechaLimite)}</strong>.</p>
     <p>${boton('Consultar el estado', `${config.urlPortal}/consulta?radicado=${radicado}`)}</p>`,
  )

export const pqrsRespondida = ({ nombre, radicado, asunto, respuesta }) =>
  componer(
    `Respuesta a tu radicado ${radicado}`,
    'Respondimos tu solicitud',
    `<p>Hola ${nombre}:</p>
     <p>Esta es la respuesta al radicado <strong>${radicado}</strong> sobre
     «${asunto}»:</p>
     <div style="background:${FONDO};border:1px solid ${LINEA};border-radius:12px;
        padding:18px 20px;margin:16px 0;">${respuesta}</div>
     <p>Si la respuesta no resuelve lo que planteaste, puedes radicar una nueva solicitud
     citando este número.</p>`,
  )

export const pqrsTrasladada = ({ nombre, radicado, dependencia }) =>
  componer(
    `Trasladamos tu radicado ${radicado}`,
    'Trasladamos tu solicitud',
    `<p>Hola ${nombre}:</p>
     <p>El asunto del radicado <strong>${radicado}</strong> corresponde a
     <strong>${dependencia}</strong>, así que lo trasladamos allí conforme al artículo 21 de la
     Ley 1755 de 2015. Esa dependencia continuará el trámite y te responderá directamente.</p>`,
  )

// --- Agenda ---------------------------------------------------------------

/**
 * Aviso a Movilidad cuando se publica un evento que cierra vias.
 *
 * No es un correo de cortesia: la Secretaria de Movilidad tiene que enterarse
 * del cierre antes que el ciudadano, por eso sale al publicar y queda anotado
 * en el evento con su fecha.
 */
export const cierreDeVias = ({ titulo, fecha, horaInicio, lugar, tramo, publicadoPor }) =>
  componer(
    `Cierre de vías: ${titulo}`,
    'Aviso de cierre de vías por evento',
    `<p>Se publicó en el portal de turismo un evento que implica cierre de vías.</p>
     ${recuadro('Evento', titulo)}
     <p><strong>Fecha:</strong> ${formatoLargo(fecha)}${horaInicio ? ` · ${horaInicio}` : ''}<br>
     <strong>Lugar:</strong> ${lugar ?? 'Por confirmar'}<br>
     <strong>Tramo afectado:</strong> ${tramo ?? 'Por definir'}</p>
     <p>Publicado por ${publicadoPor}. El aviso del cierre ya se muestra en la ficha
     pública del evento.</p>`,
  )

// --- Cuentas del panel ----------------------------------------------------

export const invitacionUsuario = ({ nombre, token, rol, invitadoPor }) =>
  componer(
    'Te invitaron al panel de Turismo Itagüí',
    'Activa tu cuenta del panel',
    `<p>Hola ${nombre}:</p>
     <p>${invitadoPor} te creó una cuenta en el panel de ${PORTAL} con el rol
     <strong>${rol.toLowerCase()}</strong>. Define tu contraseña para entrar.</p>
     <p>${boton('Activar mi cuenta', `${config.urlPortal}/admin/invitacion/${token}`)}</p>
     <p style="color:${APAGADO};font-size:13px;">El enlace vence en 7 días. Si no lo usas a
     tiempo, pide otra invitación al administrador del portal.</p>`,
  )

export const recuperarContrasena = ({ nombre, token }) =>
  componer(
    'Restablece tu contraseña',
    'Restablece tu contraseña',
    `<p>Hola ${nombre}:</p>
     <p>Recibimos una solicitud para cambiar la contraseña de tu cuenta del panel.</p>
     <p>${boton('Crear una contraseña nueva', `${config.urlPortal}/admin/restablecer/${token}`)}</p>
     <p style="color:${APAGADO};font-size:13px;">El enlace vence en una hora. Si no fuiste tú,
     ignora este mensaje: tu contraseña actual sigue funcionando.</p>`,
  )

// --- Boletin --------------------------------------------------------------

export const bienvenidaBoletin = ({ tokenBaja }) =>
  componer(
    'Te suscribiste al boletín de Turismo Itagüí',
    'Gracias por suscribirte',
    `<p>Cada semana te contamos la agenda cultural, los eventos del municipio y los sitios
     que se suman al inventario turístico.</p>
     <p>${boton('Ver la agenda', `${config.urlPortal}/agenda`)}</p>
     <p style="color:${APAGADO};font-size:13px;">¿Ya no quieres recibirlo?
     <a href="${config.urlApi}/api/boletin/baja/${tokenBaja}" style="color:${VERDE};">
     Cancela la suscripción</a> cuando quieras.</p>`,
  )

export { envoltura, componer, boton, recuadro }
