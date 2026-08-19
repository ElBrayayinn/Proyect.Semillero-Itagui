/**
 * Identificador anónimo de la visita.
 *
 * El servidor lo espera en la cabecera `x-sesion` para dos cosas: contar
 * visitantes distintos en las estadísticas —sin él, mil vistas de una persona
 * y mil vistas de mil personas son indistinguibles— y aplicar el límite de
 * rutas por sesión en vez de por IP, que en una red municipal compartida
 * castigaría a todo un edificio por lo que hiciera uno.
 *
 * No identifica a nadie y no pretende hacerlo:
 *
 *  · Es un número aleatorio, sin relación con la persona ni con el equipo.
 *  · Vive en `sessionStorage`, así que **muere al cerrar la pestaña**. No
 *    permite reconocer a quien vuelve mañana, que es justo lo que haría falta
 *    para seguir a alguien y lo que no queremos.
 *  · No viaja en una cookie: no se envía a terceros ni sobrevive al navegador.
 */

const CLAVE = 'turismo-itagui:sesion'

/**
 * Devuelve el identificador de esta visita, creándolo la primera vez.
 * @returns {string|null} `null` si el navegador no deja guardar nada.
 */
export function idDeSesion() {
  try {
    const guardado = sessionStorage.getItem(CLAVE)
    if (guardado) return guardado

    const nuevo =
      globalThis.crypto?.randomUUID?.() ??
      /// Safari antiguo no trae `randomUUID`; para un identificador de conteo
      /// basta con que no se repita, no hace falta que sea criptográfico.
      `s-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`

    sessionStorage.setItem(CLAVE, nuevo)
    return nuevo
  } catch {
    /// Safari en navegación privada lanza al escribir. Sin identificador la
    /// analítica cuenta de menos, que es preferible a romper la navegación.
    return null
  }
}

export default idDeSesion
