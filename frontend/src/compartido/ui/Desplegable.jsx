import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

import Icon from './Icon.jsx'
import useEmergente from '../datos/useEmergente.js'
import '../estilos/controles.css'

/**
 * Desplegable del portal.
 *
 * Sustituye al `<select>` nativo, que es el único control que no se puede
 * pintar: el navegador dibuja su lista con el aspecto del sistema operativo y
 * ninguna regla CSS la alcanza. A cambio de poder darle forma hay que
 * reimplementar lo que el nativo traía puesto, y eso es justo lo que hay aquí
 * abajo: el patrón `listbox` de ARIA con su teclado completo —flechas, Inicio,
 * Fin, Enter, Escape y búsqueda por letra—.
 *
 * En pantallas táctiles el nativo sigue siendo mejor (abre la rueda del
 * sistema, que es más cómoda con el pulgar), así que ahí no se sustituye.
 *
 * @param {object} props
 * @param {Array<{valor:any, texto:string, nota?:string, bloqueada?:boolean}>} props.opciones
 * @param {any}      props.valor
 * @param {Function} props.alCambiar   Recibe el valor de la opción elegida.
 * @param {string}   [props.marcador]  Texto cuando no hay nada elegido.
 * @param {boolean}  [props.bloqueado]
 * @param {boolean}  [props.compacto]  Variante de barra de herramientas.
 * @param {string}   [props.aria]      Etiqueta accesible si no hay `<label>`.
 */
export default function Desplegable({
  opciones = [],
  valor,
  alCambiar,
  marcador = 'Selecciona',
  bloqueado = false,
  compacto = false,
  aria,
  id,
}) {
  const generado = useId()
  const idLista = `${id ?? generado}-lista`

  const { abierto, setAbierto, alternar, cerrarYVolver, contenedor, disparador, panel, estilo } =
    useEmergente({ alto: 300, anchoDelDisparador: true })

  const elegida = useMemo(
    () => opciones.find((o) => String(o.valor) === String(valor)),
    [opciones, valor],
  )

  /// Opción bajo el cursor del teclado, que no es lo mismo que la elegida.
  const [activa, setActiva] = useState(0)
  const lista = useRef(null)
  const busqueda = useRef({ texto: '', hasta: 0 })

  useEffect(() => {
    if (!abierto) return
    const indice = opciones.findIndex((o) => String(o.valor) === String(valor))
    setActiva(indice >= 0 ? indice : 0)
  }, [abierto, opciones, valor])

  /// Mantiene a la vista la opción recorrida con las flechas.
  useEffect(() => {
    if (!abierto) return
    lista.current?.children[activa]?.scrollIntoView({ block: 'nearest' })
  }, [abierto, activa])

  const elegir = (opcion) => {
    if (opcion.bloqueada) return
    alCambiar?.(opcion.valor)
    cerrarYVolver()
  }

  const siguienteUtil = (desde, paso) => {
    for (let i = 1; i <= opciones.length; i += 1) {
      const indice = (desde + paso * i + opciones.length * i) % opciones.length
      if (!opciones[indice]?.bloqueada) return indice
    }
    return desde
  }

  const alTeclear = (evento) => {
    const { key } = evento

    if (!abierto) {
      if (key === 'ArrowDown' || key === 'ArrowUp' || key === 'Enter' || key === ' ') {
        evento.preventDefault()
        setAbierto(true)
      }
      return
    }

    if (key === 'ArrowDown') {
      evento.preventDefault()
      setActiva((a) => siguienteUtil(a, 1))
    } else if (key === 'ArrowUp') {
      evento.preventDefault()
      setActiva((a) => siguienteUtil(a, -1))
    } else if (key === 'Home') {
      evento.preventDefault()
      setActiva(siguienteUtil(-1, 1))
    } else if (key === 'End') {
      evento.preventDefault()
      setActiva(siguienteUtil(opciones.length, -1))
    } else if (key === 'Enter' || key === ' ') {
      evento.preventDefault()
      if (opciones[activa]) elegir(opciones[activa])
    } else if (key === 'Tab') {
      setAbierto(false)
    } else if (key.length === 1) {
      // Búsqueda por letras: escribir «gas» salta a Gastronomía. Se reinicia
      // tras un segundo de pausa, igual que el `<select>` del sistema.
      const ahora = Date.now()
      const texto = (ahora - busqueda.current.hasta < 1000 ? busqueda.current.texto : '') + key
      busqueda.current = { texto, hasta: ahora }
      const encontrada = opciones.findIndex(
        (o) => !o.bloqueada && o.texto.toLowerCase().startsWith(texto.toLowerCase()),
      )
      if (encontrada >= 0) setActiva(encontrada)
    }
  }

  return (
    <div className={`desplegable ${compacto ? 'desplegable--sm' : ''}`} ref={contenedor}>
      <button
        type="button"
        ref={disparador}
        id={id}
        className="desplegable__boton"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={abierto}
        aria-controls={abierto ? idLista : undefined}
        aria-label={aria}
        disabled={bloqueado}
        onClick={alternar}
        onKeyDown={alTeclear}
      >
        <span className={`desplegable__valor ${elegida ? '' : 'is-vacio'}`}>
          {elegida?.texto ?? marcador}
        </span>
        <Icon name="chevronDown" size={17} stroke={1.9} className="desplegable__flecha" />
      </button>

      {abierto
        ? createPortal(
            <ul
              ref={(nodo) => {
                lista.current = nodo
                panel.current = nodo
              }}
              id={idLista}
              role="listbox"
              aria-label={aria}
              className="desplegable__lista"
              style={estilo}
            >
              {opciones.length ? (
                opciones.map((o, i) => (
                  <li key={String(o.valor)}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={String(o.valor) === String(valor)}
                      aria-disabled={o.bloqueada || undefined}
                      className={`desplegable__opcion ${i === activa ? 'is-activa' : ''}`}
                      onClick={() => elegir(o)}
                      onMouseEnter={() => setActiva(i)}
                      tabIndex={-1}
                    >
                      <span>
                        {o.texto}
                        {o.nota ? <span className="desplegable__nota">{o.nota}</span> : null}
                      </span>
                      {String(o.valor) === String(valor) ? (
                        <Icon name="check" size={15} stroke={2.4} />
                      ) : null}
                    </button>
                  </li>
                ))
              ) : (
                <li className="desplegable__vacio">No hay opciones disponibles.</li>
              )}
            </ul>,
            document.body,
          )
        : null}
    </div>
  )
}
