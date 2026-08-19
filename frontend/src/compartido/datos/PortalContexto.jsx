import { createContext, useContext } from 'react'

import useConsulta from './useConsulta.js'
import api from './api.js'

/**
 * Configuración pública del portal: banderas, cartografía, datos de contacto y
 * los textos de SEO por defecto.
 *
 * Se pide una sola vez al arrancar y la comparte todo el portal. Pedirla en
 * cada vista sería una llamada por navegación para leer siempre lo mismo, y
 * dejar los datos institucionales escritos en el código volvería a poner un
 * teléfono desactualizado en el pie de página el día que la Secretaría lo
 * cambie desde el panel.
 *
 * Mientras carga, `datos` es `null` y cada vista debe seguir funcionando: la
 * configuración decora, no bloquea.
 */

const Contexto = createContext({ configuracion: null, cargando: true })

const leerConfiguracion = (senal) => api.obtener('/configuracion/publica', undefined, senal)

export function ProveedorPortal({ children }) {
  const { datos, cargando, error } = useConsulta(leerConfiguracion, [])

  return (
    <Contexto.Provider value={{ configuracion: datos, cargando, error }}>
      {children}
    </Contexto.Provider>
  )
}

/** @returns {{configuracion:object|null, cargando:boolean, error:Error|null}} */
export const usePortal = () => useContext(Contexto)

/** Bandera del portal con respaldo, para no encadenar interrogaciones. */
export function useBandera(clave, porDefecto = false) {
  const { configuracion } = usePortal()
  return configuracion?.[clave] ?? porDefecto
}

export default usePortal
