import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'

import {
  calcularRuta,
  recalcularRuta,
  confirmarLlegada,
  distanciaAlTrazado,
  etaMinutos,
  metrosEntre,
  progresoDe,
  velocidadMedia,
  DESVIO_METROS,
  DESVIO_SEGUNDOS,
  LLEGADA_METROS,
} from './navegacion-viva.js'

/**
 * Navegación en vivo, viva mientras el visitante siga dentro del portal.
 *
 * Está en un contexto por una razón concreta del diseño: «el panel conserva su
 * estado si el usuario navega dentro del portal». Si el `watchPosition` viviera
 * en el componente del panel, entrar a la ficha de la siguiente parada mataría
 * la navegación y borraría el progreso. Aquí sobrevive a cualquier cambio de
 * ruta y solo termina cuando el visitante la cierra o llega.
 *
 * El permiso de geolocalización nunca se pide de golpe: la vista muestra antes
 * un modal que explica para qué, y solo al aceptar se llama al navegador. Un
 * permiso denegado por sorpresa es irreversible sin entrar a la configuración
 * del navegador, y deja al visitante sin la función para siempre.
 */

const Contexto = createContext(null)

/** Estados por los que pasa el panel. */
export const ESTADOS = {
  INACTIVA: 'inactiva',
  PIDIENDO_PERMISO: 'pidiendo-permiso',
  CALCULANDO: 'calculando',
  EN_MARCHA: 'en-marcha',
  LLEGADA: 'llegada',
  ERROR: 'error',
}

const MENSAJES_GEO = {
  1: 'No diste permiso de ubicación. Puedes elegir un punto de partida en el mapa.',
  2: 'No pudimos leer tu ubicación. Prueba al aire libre o elige el punto en el mapa.',
  3: 'La ubicación tardó demasiado. Inténtalo otra vez o elige el punto en el mapa.',
}

export function ProveedorNavegacion({ children }) {
  const [estado, setEstado] = useState(ESTADOS.INACTIVA)
  const [destino, setDestino] = useState(null)
  const [ruta, setRuta] = useState(null)
  const [posicion, setPosicion] = useState(null)
  const [modo, setModo] = useState('PIE')
  const [error, setError] = useState(null)
  const [ofreceRecalcular, setOfreceRecalcular] = useState(false)

  /// Lo que cambia en cada latido del GPS no puede ir en estado: provocaría un
  /// render por cada lectura, varias veces por segundo.
  const vigilante = useRef(null)
  const recorrido = useRef(0)
  const anterior = useRef(null)
  const arranque = useRef(null)
  const desdeCuandoDesviado = useRef(null)

  const detenerVigilancia = useCallback(() => {
    if (vigilante.current !== null) {
      navigator.geolocation.clearWatch(vigilante.current)
      vigilante.current = null
    }
  }, [])

  /// Al salir del portal se corta la vigilancia: dejar el GPS encendido en
  /// segundo plano se come la batería del visitante.
  useEffect(() => detenerVigilancia, [detenerVigilancia])

  const terminar = useCallback(() => {
    detenerVigilancia()
    setEstado(ESTADOS.INACTIVA)
    setRuta(null)
    setDestino(null)
    setPosicion(null)
    setError(null)
    setOfreceRecalcular(false)
    recorrido.current = 0
    anterior.current = null
    arranque.current = null
    desdeCuandoDesviado.current = null
  }, [detenerVigilancia])

  const alLlegar = useCallback((sitioId) => {
    detenerVigilancia()
    setEstado(ESTADOS.LLEGADA)
    const segundos = arranque.current ? Math.round((Date.now() - arranque.current) / 1000) : undefined
    /// La analítica no debe estropear la llegada si el servidor no responde.
    confirmarLlegada({ sitioId, duracionSegundos: segundos }).catch(() => {})
  }, [detenerVigilancia])

  const atender = useCallback(
    (lectura, sitio, trazado) => {
      const punto = { lat: lectura.coords.latitude, lng: lectura.coords.longitude }
      setPosicion({ ...punto, precision: lectura.coords.accuracy })

      if (anterior.current) {
        const tramo = metrosEntre(anterior.current, punto)
        // El GPS oscila un par de metros aunque no te muevas: sumar cada
        // temblor daría kilómetros recorridos sentado en una banca.
        if (tramo !== null && tramo > 5) recorrido.current += tramo
      }
      anterior.current = punto

      const restante = metrosEntre(punto, sitio.ubicacion)
      if (restante !== null && restante <= LLEGADA_METROS) {
        alLlegar(sitio.id)
        return
      }

      const separacion = distanciaAlTrazado(punto, trazado)
      if (separacion !== null && separacion > DESVIO_METROS) {
        // Un desvío momentáneo (cruzar la calle, un túnel) no debe abrir el
        // aviso: tiene que sostenerse quince segundos.
        desdeCuandoDesviado.current ??= Date.now()
        if (Date.now() - desdeCuandoDesviado.current > DESVIO_SEGUNDOS * 1000) {
          setOfreceRecalcular(true)
        }
      } else {
        desdeCuandoDesviado.current = null
        setOfreceRecalcular(false)
      }
    },
    [alLlegar],
  )

  const vigilar = useCallback(
    (sitio, trazado) => {
      detenerVigilancia()
      vigilante.current = navigator.geolocation.watchPosition(
        (lectura) => atender(lectura, sitio, trazado),
        (fallo) => setError(MENSAJES_GEO[fallo.code] ?? 'No pudimos seguir tu ubicación.'),
        { enableHighAccuracy: true, maximumAge: 5000, timeout: 20_000 },
      )
    },
    [atender, detenerVigilancia],
  )

  /**
   * Arranca la navegación desde un origen ya conocido: el del GPS o el que el
   * visitante marcó en el mapa cuando negó el permiso.
   */
  const iniciarDesde = useCallback(
    async (origen, sitio, modoElegido = 'PIE') => {
      setEstado(ESTADOS.CALCULANDO)
      setError(null)
      setModo(modoElegido)
      setDestino(sitio)
      recorrido.current = 0
      anterior.current = origen
      arranque.current = Date.now()
      desdeCuandoDesviado.current = null
      setPosicion(origen)

      try {
        const calculada = await calcularRuta({ origen, destinoSitioId: sitio.id, modo: modoElegido })
        setRuta(calculada)
        setEstado(ESTADOS.EN_MARCHA)
        if (navigator.geolocation) vigilar(calculada.destino, calculada.geometria)
        return calculada
      } catch (fallo) {
        setError(fallo.message)
        setEstado(ESTADOS.ERROR)
        return null
      }
    },
    [vigilar],
  )

  /** Pide el permiso y arranca. Se llama desde el modal, nunca al cargar la vista. */
  const iniciar = useCallback(
    (sitio, modoElegido = 'PIE') =>
      new Promise((listo) => {
        if (!navigator.geolocation) {
          setError('Tu navegador no comparte la ubicación. Elige el punto de partida en el mapa.')
          setEstado(ESTADOS.ERROR)
          listo(null)
          return
        }

        setEstado(ESTADOS.PIDIENDO_PERMISO)
        navigator.geolocation.getCurrentPosition(
          async (lectura) => {
            const origen = { lat: lectura.coords.latitude, lng: lectura.coords.longitude }
            listo(await iniciarDesde(origen, sitio, modoElegido))
          },
          (fallo) => {
            setError(MENSAJES_GEO[fallo.code] ?? 'No pudimos leer tu ubicación.')
            setEstado(ESTADOS.ERROR)
            listo(null)
          },
          { enableHighAccuracy: true, timeout: 15_000 },
        )
      }),
    [iniciarDesde],
  )

  /** Vuelve a trazar desde donde está el visitante ahora. */
  const recalcular = useCallback(async () => {
    if (!posicion || !destino) return
    setOfreceRecalcular(false)
    desdeCuandoDesviado.current = null

    try {
      const nueva = await recalcularRuta({
        origen: { lat: posicion.lat, lng: posicion.lng },
        destinoSitioId: destino.id,
        modo,
      })
      setRuta(nueva)
      /// El trazado cambió: el vigilante tiene que medir el desvío contra el nuevo.
      if (navigator.geolocation) vigilar(nueva.destino, nueva.geometria)
    } catch (fallo) {
      setError(fallo.message)
    }
  }, [posicion, destino, modo, vigilar])

  const progreso = useMemo(() => {
    if (!ruta) return null

    const total = ruta.distanciaMetros ?? 0
    const restante = Math.max(0, total - recorrido.current)
    const segundos = arranque.current ? (Date.now() - arranque.current) / 1000 : 0

    return {
      porcentaje: progresoDe({ recorridoMetros: recorrido.current, totalMetros: total }),
      restanteMetros: restante,
      etaMinutos: etaMinutos({
        restanteMetros: restante,
        metrosPorSegundo: velocidadMedia({
          recorridoMetros: recorrido.current,
          segundosTranscurridos: segundos,
        }),
        respaldoSegundos: ruta.duracionSegundos,
      }),
    }
    // `posicion` no se usa dentro, pero es lo que marca el latido del GPS: sin
    // ella el progreso se calcularía una sola vez y se quedaría congelado.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ruta, posicion])

  const valor = useMemo(
    () => ({
      estado,
      activa: estado !== ESTADOS.INACTIVA,
      destino,
      ruta,
      posicion,
      modo,
      error,
      progreso,
      ofreceRecalcular,
      iniciar,
      iniciarDesde,
      recalcular,
      terminar,
    }),
    [estado, destino, ruta, posicion, modo, error, progreso, ofreceRecalcular, iniciar, iniciarDesde, recalcular, terminar],
  )

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>
}

export function useNavegacion() {
  const valor = useContext(Contexto)
  if (!valor) throw new Error('useNavegacion necesita estar dentro de ProveedorNavegacion')
  return valor
}

export default useNavegacion
