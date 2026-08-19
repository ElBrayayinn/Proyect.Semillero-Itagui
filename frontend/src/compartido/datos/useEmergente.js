import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'

/**
 * Comportamiento común de los paneles que se abren sobre la página: el
 * desplegable, el calendario y el selector de hora.
 *
 * Lo que resuelve, y que cada control habría resuelto a su manera:
 *
 *  · **Se pintan fuera del árbol.** Casi todos estos controles viven dentro de
 *    un `.panel`, que recorta con `overflow: hidden` para redondear sus
 *    esquinas, o de una tabla con desplazamiento horizontal. Un panel
 *    posicionado dentro de ellos se corta por la mitad, así que se lleva al
 *    `body` con `position: fixed` y coordenadas de ventana.
 *  · **Cerrar al pinchar fuera y con Escape.** Un panel que sólo se cierra
 *    volviendo a pulsar el disparador deja al usuario atrapado.
 *  · **Devolver el foco al disparador.** Al cerrar con teclado, el foco tiene
 *    que volver de donde salió o la tabulación reempieza desde el principio
 *    del documento.
 *  · **Abrir hacia arriba si no cabe debajo.** En la última fila de una tabla
 *    larga, un panel que se despliega hacia abajo queda fuera de la ventana.
 *
 * @param {{alto?:number, anchoDelDisparador?:boolean}} [opciones]
 */
export default function useEmergente({ alto = 300, anchoDelDisparador = false } = {}) {
  const [abierto, setAbierto] = useState(false)
  const [posicion, setPosicion] = useState(null)

  const contenedor = useRef(null)
  const disparador = useRef(null)
  const panel = useRef(null)

  const medir = useCallback(() => {
    const caja = disparador.current?.getBoundingClientRect()
    if (!caja) return

    const debajo = window.innerHeight - caja.bottom
    const arriba = debajo < alto && caja.top > debajo

    setPosicion({
      arriba,
      top: arriba ? undefined : caja.bottom + 6,
      bottom: arriba ? window.innerHeight - caja.top + 6 : undefined,
      left: caja.left,
      /// Se limita al ancho de la ventana para que un disparador pegado al
      /// borde derecho no empuje el panel fuera de la pantalla.
      maxAncho: window.innerWidth - caja.left - 12,
      ancho: anchoDelDisparador ? caja.width : undefined,
    })
  }, [alto, anchoDelDisparador])

  /// Antes de pintar, para que el panel no aparezca en (0,0) y luego salte.
  useLayoutEffect(() => {
    if (abierto) medir()
  }, [abierto, medir])

  useEffect(() => {
    if (!abierto) return undefined

    const alPulsarFuera = (evento) => {
      const dentro =
        contenedor.current?.contains(evento.target) || panel.current?.contains(evento.target)
      if (!dentro) setAbierto(false)
    }

    const alTeclear = (evento) => {
      if (evento.key !== 'Escape') return
      evento.stopPropagation()
      setAbierto(false)
      disparador.current?.focus()
    }

    // Al desplazar, el disparador se mueve y el panel —que es fijo— no lo
    // seguiría. Se vuelve a medir en captura para enterarse también del
    // desplazamiento de contenedores internos, no sólo del de la ventana.
    window.addEventListener('scroll', medir, true)
    window.addEventListener('resize', medir)
    document.addEventListener('mousedown', alPulsarFuera, true)
    document.addEventListener('keydown', alTeclear)

    return () => {
      window.removeEventListener('scroll', medir, true)
      window.removeEventListener('resize', medir)
      document.removeEventListener('mousedown', alPulsarFuera, true)
      document.removeEventListener('keydown', alTeclear)
    }
  }, [abierto, medir])

  const alternar = () => setAbierto((a) => !a)

  const cerrarYVolver = () => {
    setAbierto(false)
    disparador.current?.focus()
  }

  /// Estilo listo para el elemento flotante, con las medidas ya resueltas.
  const estilo = posicion
    ? {
        position: 'fixed',
        // Va aquí y no en la hoja de estilos porque el panel tiene que quedar
        // por encima de cualquier tarjeta del portal pase lo que pase, y una
        // regla de CSS puede perder por especificidad o por orden de carga.
        zIndex: 900,
        top: posicion.top,
        bottom: posicion.bottom,
        left: posicion.left,
        width: posicion.ancho,
        maxWidth: posicion.maxAncho,
      }
    : { position: 'fixed', zIndex: 900, visibility: 'hidden' }

  return {
    abierto,
    setAbierto,
    alternar,
    cerrarYVolver,
    contenedor,
    disparador,
    panel,
    estilo,
  }
}
