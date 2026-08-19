/**
 * Acciones del visitante: enviar un formulario, calcular una ruta, guardar una
 * parada.
 *
 * Es la otra mitad de `useConsulta`. Una lectura pinta un esqueleto; una acción
 * pinta un spinner pequeño dentro del botón que la disparó, y por eso necesita
 * cosas distintas: `detalles` por campo para marcar los inputs, y un candado
 * que impide el doble envío —el clic nervioso sobre «Enviar» es la forma más
 * común de radicar dos veces la misma PQRS—.
 */

import { useCallback, useRef, useState } from 'react'
import { fueCancelada } from './api.js'

/**
 * @param {(...argumentos:any[]) => Promise<any>} accion
 * @returns {{ejecutar:Function, enCurso:boolean, error:Error|null,
 *            detalles:object|null, resultado:any, limpiar:Function}}
 */
export function useAccion(accion) {
  const [enCurso, setEnCurso] = useState(false)
  const [error, setError] = useState(null)
  const [resultado, setResultado] = useState(null)

  /// El estado no sirve de candado: entre dos clics seguidos React todavía no
  /// ha vuelto a renderizar y `enCurso` seguiría en `false`.
  const ocupado = useRef(false)

  const limpiar = useCallback(() => {
    setError(null)
    setResultado(null)
  }, [])

  const ejecutar = useCallback(
    async (...argumentos) => {
      if (ocupado.current) return undefined
      ocupado.current = true
      setEnCurso(true)
      setError(null)

      try {
        const valor = await accion(...argumentos)
        setResultado(valor)
        return valor
      } catch (fallo) {
        if (!fueCancelada(fallo)) setError(fallo)
        return undefined
      } finally {
        ocupado.current = false
        setEnCurso(false)
      }
    },
    [accion],
  )

  return { ejecutar, enCurso, error, detalles: error?.detalles ?? null, resultado, limpiar }
}

export default useAccion
