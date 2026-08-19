/**
 * Hook único de lectura del portal: `{datos, cargando, error, recargar}`.
 *
 * Todas las vistas cargan igual, y por eso todas fallan igual y todas muestran
 * su esqueleto igual. Lo que resuelve, y que cada vista habría resuelto a su
 * manera:
 *
 *  · **Duración mínima de 300 ms.** Con la API en la misma máquina una consulta
 *    tarda 20 ms: el esqueleto aparecería y desaparecería como un parpadeo, que
 *    molesta más que esperar. Por debajo del umbral se espera lo que falte.
 *  · **Cancelación.** Al cambiar los filtros o desmontar la vista se aborta la
 *    petición en vuelo. Sin esto, una respuesta lenta pisa a una rápida y la
 *    lista termina mostrando el filtro anterior.
 *  · **Contenido previo válido.** Mientras se recarga, `datos` conserva lo que
 *    ya había, y `refrescando` se enciende. Esa es la diferencia entre el
 *    esqueleto de forma (primera carga) y la píldora «Buscando sitios…».
 */

import { useCallback, useEffect, useRef, useState } from 'react'
import { fueCancelada } from './api.js'

/** Bajo este umbral el esqueleto parpadea en vez de informar. */
export const MINIMO_VISIBLE_MS = 300

const esperar = (ms) => new Promise((listo) => setTimeout(listo, ms))

/**
 * @param {(senal: AbortSignal) => Promise<any>} consultar
 * @param {Array} dependencias — cuando cambian, se vuelve a consultar
 * @param {{inicial?:any, activo?:boolean}} [opciones]
 */
export function useConsulta(consultar, dependencias = [], opciones = {}) {
  const { inicial = null, activo = true } = opciones

  const [datos, setDatos] = useState(inicial)
  const [error, setError] = useState(null)
  const [cargando, setCargando] = useState(activo)
  const [refrescando, setRefrescando] = useState(false)

  /// Sin esto, `consultar` sería una dependencia nueva en cada render y el
  /// efecto se dispararía en bucle.
  const referencia = useRef(consultar)
  referencia.current = consultar

  const [intento, setIntento] = useState(0)
  const recargar = useCallback(() => setIntento((n) => n + 1), [])

  // Encender `activo` no basta: el efecto que lanza la consulta corre después
  // de pintar, así que quedaría un render con `cargando` apagado y `datos`
  // todavía vacío. Quien consume el hook lee eso como «ya cargó y no hay
  // nada» y entra a pintar una ficha inexistente. Se ajusta durante el render
  // —patrón admitido por React— para que ese hueco no exista.
  const [activoPrevio, setActivoPrevio] = useState(activo)
  if (activo !== activoPrevio) {
    setActivoPrevio(activo)
    setCargando(activo)
  }

  const tieneDatos = datos !== null && datos !== undefined

  useEffect(() => {
    if (!activo) {
      setCargando(false)
      return undefined
    }

    const control = new AbortController()
    let vigente = true

    const inicio = Date.now()
    if (tieneDatos) setRefrescando(true)
    else setCargando(true)
    setError(null)

    referencia
      .current(control.signal)
      .then(async (resultado) => {
        const transcurrido = Date.now() - inicio
        if (transcurrido < MINIMO_VISIBLE_MS) await esperar(MINIMO_VISIBLE_MS - transcurrido)
        if (!vigente) return
        setDatos(resultado)
      })
      .catch((fallo) => {
        /// Abortada: la reemplazó otra consulta, no hay nada que contar.
        if (!vigente || fueCancelada(fallo)) return
        setError(fallo)
      })
      .finally(() => {
        if (!vigente) return
        setCargando(false)
        setRefrescando(false)
      })

    return () => {
      vigente = false
      control.abort()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...dependencias, intento, activo])

  return { datos, cargando, refrescando, error, recargar }
}

export default useConsulta
