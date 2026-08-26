import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'

import {
  calcularRuta,
  recalcularRuta,
  confirmarLlegada,
  partirTrazado,
  instruccionActiva,
  etaMinutos,
  metrosEntre,
  progresoDe,
  velocidadMedia,
  DESVIO_METROS,
  DESVIO_SEGUNDOS,
  LLEGADA_METROS,
  AVISO_PROXIMIDAD_METROS,
  ESPERA_ENTRE_RECALCULOS_SEGUNDOS,
} from './navegacion-viva.js'

/**
 * El backend entrega la geometría como `[lng, lat]` (el orden de ArcGIS);
 * Leaflet —y por tanto `tramos`— la quiere como `[lat, lng]`. Misma conversión
 * que ya hace `TrazadoRuta` en Mapa.jsx para el trazado completo.
 */
const enLatLng = (geometria) => (geometria || []).map(([lng, lat]) => [lat, lng])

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

/**
 * Mensaje para cuando la señal se pierde CON LA NAVEGACIÓN YA EN MARCHA —caso
 * distinto de `MENSAJES_GEO`, que es solo para el permiso/arranque. Aquí el
 * visitante ya había aceptado y avanzado: no tiene sentido tratarlo como si
 * nunca hubiera dado permiso, ni vaciar lo que ya se calculó.
 */
export const MENSAJE_SENAL_PERDIDA =
  'Perdimos tu señal de GPS. Sigues viendo tu última posición conocida; te avisamos apenas se recupere.'

export function ProveedorNavegacion({ children }) {
  const [estado, setEstado] = useState(ESTADOS.INACTIVA)
  const [destino, setDestino] = useState(null)
  const [ruta, setRuta] = useState(null)
  const [posicion, setPosicion] = useState(null)
  const [modo, setModo] = useState('PIE')
  const [error, setError] = useState(null)
  // Distinto de `error`: `error` es un fallo de permiso/arranque (bloqueante,
  // antes de tener ruta). `senalPerdida` es el GPS fallando DURANTE una
  // navegación que ya iba en marcha -- el mapa sigue mostrando la última
  // posición conocida, no se resetea nada, solo se avisa.
  const [senalPerdida, setSenalPerdida] = useState(false)
  const [ofreceRecalcular, setOfreceRecalcular] = useState(false)
  const [tramos, setTramos] = useState({ recorrido: [], restante: [] })
  const [instruccion, setInstruccion] = useState(null)
  const [vozActiva, setVozActiva] = useState(true)

  /// Lo que cambia en cada latido del GPS no puede ir en estado: provocaría un
  /// render por cada lectura, varias veces por segundo.
  const vigilante = useRef(null)
  const recorrido = useRef(0)
  const anterior = useRef(null)
  const arranque = useRef(null)
  const desdeCuandoDesviado = useRef(null)
  // Cuándo fue el último recálculo (manual o automático): entre dos no puede
  // pasar menos de `ESPERA_ENTRE_RECALCULOS_SEGUNDOS`, o cada temblor del GPS
  // en una calle sin salida facturaría una petición nueva a ArcGIS.
  const ultimoRecalculo = useRef(0)
  // Qué paso y qué aviso de proximidad ya se anunciaron por voz, para no
  // repetir el mismo mensaje en cada lectura del GPS mientras dura el tramo.
  const pasoAnunciado = useRef(-1)
  const avisoAnunciado = useRef(-1)
  const vozActivaRef = useRef(true)
  // `atender` se define antes que `recalcular` pero necesita llamarlo cuando
  // detecta un desvío sostenido: se guarda en un ref para no crear un ciclo de
  // dependencias entre los dos callbacks.
  const recalcularRef = useRef(() => {})

  useEffect(() => {
    vozActivaRef.current = vozActiva
  }, [vozActiva])

  // ─── Voz ──────────────────────────────────────────────────
  const hablar = useCallback((texto) => {
    if (!vozActivaRef.current || !texto) return
    if (typeof window === 'undefined' || !window.speechSynthesis) return
    try {
      // Corta cualquier anuncio anterior sin terminar: si dos maniobras llegan
      // seguidas (cruces cercanos) no se encolan para sonar tarde, cuando ya
      // no aplican.
      window.speechSynthesis.cancel()
      const mensaje = new SpeechSynthesisUtterance(texto)
      mensaje.lang = 'es-CO'
      mensaje.rate = 1
      window.speechSynthesis.speak(mensaje)
    } catch {
      // La síntesis de voz es un extra: si el navegador la bloquea, se sigue sin ella.
    }
  }, [])

  const callar = useCallback(() => {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel()
    }
  }, [])

  /// Silenciar la voz al desmontar: nada peor que una indicación sonando
  /// después de que el visitante ya cerró el panel.
  useEffect(() => callar, [callar])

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
    callar()
    setEstado(ESTADOS.INACTIVA)
    setRuta(null)
    setDestino(null)
    setPosicion(null)
    setError(null)
    setSenalPerdida(false)
    setOfreceRecalcular(false)
    setTramos({ recorrido: [], restante: [] })
    setInstruccion(null)
    recorrido.current = 0
    anterior.current = null
    arranque.current = null
    desdeCuandoDesviado.current = null
    ultimoRecalculo.current = 0
    pasoAnunciado.current = -1
    avisoAnunciado.current = -1
  }, [detenerVigilancia, callar])

  const alLlegar = useCallback((sitioId, nombreSitio) => {
    detenerVigilancia()
    setEstado(ESTADOS.LLEGADA)
    hablar(`Has llegado a ${nombreSitio || 'tu destino'}.`)
    const segundos = arranque.current ? Math.round((Date.now() - arranque.current) / 1000) : undefined
    /// La analítica no debe estropear la llegada si el servidor no responde.
    confirmarLlegada({ sitioId, duracionSegundos: segundos }).catch(() => {})
  }, [detenerVigilancia, hablar])

  const atender = useCallback(
    (lectura, sitio, trazado, indicaciones) => {
      // Lectura válida: si veníamos de un aviso de señal perdida, se retira
      // antes de procesar nada más -- la señal ya se recuperó.
      setSenalPerdida(false)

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
        alLlegar(sitio.id, sitio.nombre)
        return
      }

      // Una sola proyección sobre el trazado sirve para tres cosas: saber si
      // el visitante se salió, partir la geometría en recorrido/restante y
      // ubicar la maniobra activa sobre `indicaciones`.
      const ubicacion = partirTrazado(punto, trazado)

      if (ubicacion) {
        const enLatLngTrazado = enLatLng(trazado)
        setTramos({
          recorrido: enLatLngTrazado.slice(0, ubicacion.indice + 1),
          restante: enLatLngTrazado.slice(ubicacion.indice),
        })

        const activa = instruccionActiva(indicaciones, ubicacion.recorridoM)
        setInstruccion(activa)

        if (activa) {
          if (pasoAnunciado.current !== activa.indice) {
            // Cambió el paso: se anuncia la maniobra nueva y se limpia el
            // aviso de proximidad, que era del paso anterior.
            pasoAnunciado.current = activa.indice
            avisoAnunciado.current = -1
            hablar(activa.texto)
          } else if (
            activa.siguienteTexto &&
            activa.distanciaM <= AVISO_PROXIMIDAD_METROS &&
            avisoAnunciado.current !== activa.indice
          ) {
            avisoAnunciado.current = activa.indice
            hablar(`En ${Math.round(activa.distanciaM / 10) * 10} metros, ${activa.siguienteTexto}`)
          }
        }
      }

      const separacion = ubicacion?.distanciaM ?? null
      if (separacion !== null && separacion > DESVIO_METROS) {
        // Un desvío momentáneo (cruzar la calle, un túnel) no debe disparar
        // nada: tiene que sostenerse quince segundos.
        desdeCuandoDesviado.current ??= Date.now()
        const sostenido = Date.now() - desdeCuandoDesviado.current > DESVIO_SEGUNDOS * 1000
        if (sostenido) {
          // Se ofrece (o se anuncia como en curso) apenas se sostiene el
          // desvío; si ya se recalculó hace poco, se espera sin martillar a
          // ArcGIS con otra petición.
          setOfreceRecalcular(true)
          const pasoElTiempo =
            Date.now() - ultimoRecalculo.current > ESPERA_ENTRE_RECALCULOS_SEGUNDOS * 1000
          if (pasoElTiempo) {
            desdeCuandoDesviado.current = null
            recalcularRef.current()
          }
        }
      } else {
        desdeCuandoDesviado.current = null
        setOfreceRecalcular(false)
      }
    },
    [alLlegar, hablar],
  )

  const vigilar = useCallback(
    (sitio, trazado, indicaciones) => {
      detenerVigilancia()
      vigilante.current = navigator.geolocation.watchPosition(
        (lectura) => atender(lectura, sitio, trazado, indicaciones),
        // Un fallo aquí ocurre CON LA NAVEGACIÓN YA EN MARCHA -- no es lo
        // mismo que negar el permiso al empezar (eso lo maneja `iniciar`,
        // más abajo, con `setError`). Da igual el código del fallo (permiso
        // revocado a medio camino, señal débil, timeout transitorio): en los
        // tres casos el mapa debe seguir mostrando la última posición
        // conocida, sin resetear `estado`, `tramos` ni `posicion`. Solo se
        // avisa con `senalPerdida`.
        () => setSenalPerdida(true),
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
      setSenalPerdida(false)
      setOfreceRecalcular(false)
      setModo(modoElegido)
      setDestino(sitio)
      recorrido.current = 0
      anterior.current = origen
      arranque.current = Date.now()
      desdeCuandoDesviado.current = null
      // Cuenta como el "último recálculo": un desvío que aparezca a los dos
      // segundos de arrancar (GPS inicial dando saltos) no debe recalcular ya.
      ultimoRecalculo.current = Date.now()
      pasoAnunciado.current = -1
      avisoAnunciado.current = -1
      setPosicion(origen)

      try {
        const calculada = await calcularRuta({ origen, destinoSitioId: sitio.id, modo: modoElegido })
        setRuta(calculada)
        setTramos({ recorrido: [], restante: enLatLng(calculada.geometria) })
        setInstruccion(instruccionActiva(calculada.indicaciones, 0))
        setEstado(ESTADOS.EN_MARCHA)
        if (navigator.geolocation) vigilar(calculada.destino, calculada.geometria, calculada.indicaciones)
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

  /**
   * Vuelve a trazar desde donde está el visitante ahora.
   *
   * La llama tanto el botón (recálculo manual, siempre inmediato) como
   * `atender` cuando el desvío se sostiene 15 s (recálculo automático, que sí
   * respeta `ESPERA_ENTRE_RECALCULOS_SEGUNDOS` desde afuera). Por eso aquí no
   * se vuelve a comprobar el tiempo: solo se dispara y se registra cuándo.
   */
  const recalcular = useCallback(async () => {
    if (!posicion || !destino) return
    // `ofreceRecalcular` se queda en true mientras dura la petición: es la
    // bandera con la que la UI distingue "te saliste" de "recalculando".
    setOfreceRecalcular(true)
    // Limpia cualquier fallo de un recálculo anterior: si este nuevo intento
    // tiene éxito, ese error ya no aplica y no debe seguir bloqueando el
    // panel por el resto del viaje.
    setError(null)
    ultimoRecalculo.current = Date.now()
    desdeCuandoDesviado.current = null
    hablar('Recalculando la ruta.')

    try {
      const nueva = await recalcularRuta({
        origen: { lat: posicion.lat, lng: posicion.lng },
        destinoSitioId: destino.id,
        modo,
      })
      setRuta(nueva)
      setTramos({ recorrido: [], restante: enLatLng(nueva.geometria) })
      setInstruccion(instruccionActiva(nueva.indicaciones, 0))
      pasoAnunciado.current = -1
      avisoAnunciado.current = -1
      /// El trazado cambió: el vigilante tiene que medir el desvío contra el nuevo.
      if (navigator.geolocation) vigilar(nueva.destino, nueva.geometria, nueva.indicaciones)
    } catch (fallo) {
      setError(fallo.message)
    } finally {
      setOfreceRecalcular(false)
    }
  }, [posicion, destino, modo, vigilar, hablar])

  /// `atender` llama a la versión más reciente de `recalcular` a través de
  /// este ref: así no hace falta declarar `atender` después de `recalcular`
  /// ni crear un ciclo de dependencias entre los dos callbacks.
  useEffect(() => {
    recalcularRef.current = recalcular
  }, [recalcular])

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
      senalPerdida,
      progreso,
      ofreceRecalcular,
      // Trazado partido en lo ya andado y lo que falta, listo en [lat, lng]
      // para pintarlo en Leaflet; se recalcula en cada lectura del GPS.
      tramos,
      // Maniobra activa según `ruta.indicaciones`: {texto, distanciaM, indice,
      // total, siguienteTexto} — null si la ruta no trae indicaciones.
      instruccion,
      vozActiva,
      setVozActiva,
      iniciar,
      iniciarDesde,
      recalcular,
      terminar,
    }),
    [
      estado,
      destino,
      ruta,
      posicion,
      modo,
      error,
      senalPerdida,
      progreso,
      ofreceRecalcular,
      tramos,
      instruccion,
      vozActiva,
      iniciar,
      iniciarDesde,
      recalcular,
      terminar,
    ],
  )

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>
}

export function useNavegacion() {
  const valor = useContext(Contexto)
  if (!valor) throw new Error('useNavegacion necesita estar dentro de ProveedorNavegacion')
  return valor
}

export default useNavegacion
