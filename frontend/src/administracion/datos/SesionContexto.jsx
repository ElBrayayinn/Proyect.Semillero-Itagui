import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'

import api, { ponerAcceso, alExpirarLaSesion } from '@/compartido/datos/api.js'

/**
 * Sesión del panel.
 *
 * El servidor devuelve dos credenciales con vidas distintas: un token de acceso
 * corto, que viaja en la cabecera `Authorization`, y un refresco largo, que va
 * en una cookie httpOnly que ningún script puede leer. Aquí sólo se guarda el
 * primero, y en memoria: si se guardara en `localStorage`, cualquier script
 * inyectado en el panel podría llevárselo y actuar como el funcionario que lo
 * dejó abierto.
 *
 * La contrapartida es que al recargar la página no hay token. Por eso lo
 * primero que hace el proveedor es intentar un refresco: si la cookie sigue
 * viva, la sesión se recupera sola; si no, se pide entrar de nuevo.
 */

const Contexto = createContext(null)

const entrar = (credenciales) => api.crear('/auth/login', credenciales)
const refrescar = () => api.crear('/auth/refresh')
const salir = () => api.crear('/auth/logout')

export function ProveedorSesion({ children }) {
  const [usuario, setUsuario] = useState(null)
  const [comprobando, setComprobando] = useState(true)

  /// El refresco en curso se comparte: tres llamadas que caducan a la vez no
  /// deben disparar tres refrescos y quemar dos tokens.
  const refrescoEnCurso = useRef(null)

  const adoptar = useCallback((respuesta) => {
    ponerAcceso(respuesta?.acceso ?? null)
    setUsuario(respuesta?.usuario ?? null)
    return Boolean(respuesta?.acceso)
  }, [])

  const renovar = useCallback(async () => {
    if (!refrescoEnCurso.current) {
      refrescoEnCurso.current = refrescar()
        .then(adoptar)
        .catch(() => {
          /// Sin refresco válido la sesión terminó; no es un error que mostrar.
          adoptar(null)
          return false
        })
        .finally(() => {
          refrescoEnCurso.current = null
        })
    }
    return refrescoEnCurso.current
  }, [adoptar])

  /// El cliente HTTP necesita saber a quién llamar cuando un 401 sea recuperable.
  useEffect(() => {
    alExpirarLaSesion(renovar)
    return () => alExpirarLaSesion(null)
  }, [renovar])

  useEffect(() => {
    let vivo = true
    renovar().finally(() => {
      if (vivo) setComprobando(false)
    })
    return () => {
      vivo = false
    }
  }, [renovar])

  const iniciarSesion = useCallback(
    async (credenciales) => {
      const respuesta = await entrar(credenciales)
      adoptar(respuesta)
      return respuesta.usuario
    },
    [adoptar],
  )

  const cerrarSesion = useCallback(async () => {
    try {
      await salir()
    } finally {
      /// Aunque el servidor falle, aquí la sesión se acaba igual.
      adoptar(null)
    }
  }, [adoptar])

  const valor = useMemo(
    () => ({
      usuario,
      comprobando,
      autenticado: Boolean(usuario),
      iniciarSesion,
      cerrarSesion,
      /**
       * Adopta unas credenciales que ya vienen de otra parte.
       *
       * Aceptar una invitación y restablecer la contraseña terminan como el
       * login —el servidor devuelve token y usuario—, así que la sesión se
       * abre ahí mismo. Pedir después que escriba la contraseña que acaba de
       * elegir sólo añadiría un paso.
       */
      adoptarSesion: adoptar,
      /** ¿El rol de esta persona incluye la capacidad? */
      puede: (capacidad) => Boolean(usuario?.capacidades?.includes(capacidad)),
    }),
    [usuario, comprobando, iniciarSesion, cerrarSesion, adoptar],
  )

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>
}

export function useSesion() {
  const valor = useContext(Contexto)
  if (!valor) throw new Error('useSesion necesita estar dentro de ProveedorSesion')
  return valor
}

export default useSesion
