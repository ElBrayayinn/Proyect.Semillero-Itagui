/**
 * Enlaces externos de una ficha: sitio web y redes sociales.
 *
 * Lo que hay guardado no tiene una forma sola. En la base conviven
 * `ejemplo.com`, `https://ejemplo.com/`, `@turismoitagui`,
 * `instagram.com/turismoitagui` y `3234531280`, porque cada uno lo escribió una
 * persona distinta en un formulario de texto libre. Normalizar al pintar —y no
 * al guardar— es lo único que funciona con los datos que ya existen.
 *
 * Un `href` mal armado no da error: da un enlace que lleva a `localhost` o que
 * no lleva a ninguna parte, y eso en una ficha oficial de la Alcaldía es peor
 * que no mostrar nada.
 */

/** Esquemas que no queremos servir aunque alguien los escriba en el panel. */
const ESQUEMA_SEGURO = /^https?:\/\//i

/**
 * Dirección web completa, o `null` si lo guardado no da para una.
 *
 * Sin esquema el navegador trata `ejemplo.com` como ruta relativa y el enlace
 * acaba en `localhost:5173/sitios/ejemplo.com`.
 */
export function urlWeb(valor) {
  const texto = String(valor ?? '').trim()
  if (!texto) return null
  /// `javascript:` y demás se descartan: sólo se sirve http(s).
  if (/^[a-z][a-z0-9+.-]*:/i.test(texto) && !ESQUEMA_SEGURO.test(texto)) return null
  const completa = ESQUEMA_SEGURO.test(texto) ? texto : `https://${texto}`

  try {
    const url = new URL(completa)
    return url.hostname.includes('.') ? url.toString() : null
  } catch {
    return null
  }
}

/** Cómo se lee una dirección web en pantalla: sin esquema ni barra final. */
export const webLegible = (url) =>
  String(url ?? '')
    .replace(ESQUEMA_SEGURO, '')
    .replace(/^www\./, '')
    .replace(/\/$/, '')

/** Usuario de una red a partir de lo guardado, venga como arroba o como URL. */
function usuarioDe(valor, dominio) {
  const texto = String(valor ?? '').trim()
  if (!texto) return null

  if (texto.includes(dominio)) {
    /// `instagram.com/turismoitagui/?hl=es` → `turismoitagui`
    const resto = texto.split(dominio)[1] ?? ''
    const limpio = resto.replace(/^\//, '').split(/[/?#]/)[0]
    return limpio || null
  }

  return texto.replace(/^@/, '') || null
}

/**
 * Número de WhatsApp en el formato que exige `wa.me`: sólo dígitos y con
 * indicativo. Los diez dígitos de un celular colombiano se guardan sin el 57.
 */
function whatsappDe(valor) {
  const digitos = String(valor ?? '').replace(/\D/g, '')
  if (digitos.length < 7) return null
  if (digitos.length === 10) return `57${digitos}`
  return digitos
}

/**
 * Redes de una ficha, listas para pintar.
 *
 * @param {{instagram?:string, facebook?:string, whatsapp?:string}|null} redes
 * @returns {Array<{clave:string, icono:string, texto:string, url:string}>}
 */
export function enlacesDeRedes(redes) {
  if (!redes || typeof redes !== 'object') return []

  const lista = []

  const instagram = usuarioDe(redes.instagram, 'instagram.com')
  if (instagram) {
    lista.push({
      clave: 'instagram',
      icono: 'instagram',
      texto: `@${instagram}`,
      url: `https://instagram.com/${instagram}`,
    })
  }

  const facebook = usuarioDe(redes.facebook, 'facebook.com')
  if (facebook) {
    lista.push({
      clave: 'facebook',
      icono: 'facebook',
      texto: facebook,
      url: `https://facebook.com/${facebook}`,
    })
  }

  const whatsapp = whatsappDe(redes.whatsapp)
  if (whatsapp) {
    lista.push({
      clave: 'whatsapp',
      icono: 'whatsapp',
      texto: 'WhatsApp',
      url: `https://wa.me/${whatsapp}`,
    })
  }

  return lista
}
