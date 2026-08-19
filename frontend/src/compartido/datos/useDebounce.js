/**
 * Retardo del valor de un campo de texto.
 *
 * El diseño fija 300 ms para el buscador del encabezado y el de la vista de
 * sitios: es el tiempo que separa «sigue escribiendo» de «terminó de escribir».
 * Con menos se consulta a cada tecla; con más, la lista parece congelada.
 */

import { useEffect, useState } from 'react'

export const RETARDO_BUSQUEDA = 300

export function useDebounce(valor, retardo = RETARDO_BUSQUEDA) {
  const [retrasado, setRetrasado] = useState(valor)

  useEffect(() => {
    // Vaciar el campo se atiende al instante: el visitante que borra quiere
    // ver de vuelta el listado completo, no esperar otro tercio de segundo.
    if (!valor) {
      setRetrasado(valor)
      return undefined
    }

    const temporizador = setTimeout(() => setRetrasado(valor), retardo)
    return () => clearTimeout(temporizador)
  }, [valor, retardo])

  return retrasado
}

export default useDebounce
