import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import Icon from '@/compartido/ui/Icon.jsx'
import useDebounce from '@/compartido/datos/useDebounce.js'
import { fueCancelada } from '@/compartido/datos/api.js'
import {
  sugerencias,
  populares,
  recientes,
  recordar,
  MINIMO_SUGERENCIA,
} from '../datos/busqueda.js'
import '../estilos/buscador-header.css'

/**
 * Buscador del encabezado (§8.2).
 *
 * Empieza como un icono y se abre a campo con ⌘K o Ctrl+K. Tres decisiones que
 * no se ven pero se notan:
 *
 *  · **Cada tecla cancela la petición anterior.** Sin eso, escribir «ditaires»
 *    dispara ocho consultas y la que llega tarde pisa a la buena: el visitante
 *    ve sugerencias de «dita» debajo de «ditaires».
 *  · **Las flechas mueven el foco visual, no el del navegador.** El campo nunca
 *    pierde el foco real, así que se puede seguir escribiendo mientras se
 *    recorre la lista. Es lo que hace `aria-activedescendant`.
 *  · **Al cerrar, el foco vuelve al botón.** Escapar de un menú y quedarse sin
 *    saber dónde está el cursor es la forma más rápida de perder a quien navega
 *    con teclado.
 */
export default function BuscadorHeader() {
  const [abierto, setAbierto] = useState(false)
  const [texto, setTexto] = useState('')
  const [lista, setLista] = useState([])
  const [destacada, setDestacada] = useState(-1)
  const [cargando, setCargando] = useState(false)

  const navegar = useNavigate()
  const campo = useRef(null)
  const boton = useRef(null)
  const caja = useRef(null)
  const idLista = useId()

  const consulta = useDebounce(texto)

  const cerrar = useCallback((devolverFoco = true) => {
    setAbierto(false)
    setTexto('')
    setLista([])
    setDestacada(-1)
    if (devolverFoco) boton.current?.focus()
  }, [])

  /// ⌘K en Mac, Ctrl+K en el resto. Es el atajo que ya espera todo el mundo.
  useEffect(() => {
    const alPulsar = (evento) => {
      if ((evento.metaKey || evento.ctrlKey) && evento.key.toLowerCase() === 'k') {
        evento.preventDefault()
        setAbierto(true)
      }
    }
    window.addEventListener('keydown', alPulsar)
    return () => window.removeEventListener('keydown', alPulsar)
  }, [])

  /// Al abrir, el cursor va al campo tras la animación de ancho.
  useEffect(() => {
    if (abierto) campo.current?.focus()
  }, [abierto])

  /// Un clic fuera cierra sin devolver el foco: el visitante ya está en otro lado.
  useEffect(() => {
    if (!abierto) return undefined
    const alClicar = (evento) => {
      if (!caja.current?.contains(evento.target)) cerrar(false)
    }
    document.addEventListener('mousedown', alClicar)
    return () => document.removeEventListener('mousedown', alClicar)
  }, [abierto, cerrar])

  // Sugerencias desde el segundo carácter. Por debajo de eso, lo que se ofrece
  // es el historial y lo más buscado, que no cuesta una consulta por letra.
  useEffect(() => {
    if (!abierto) return undefined

    if (consulta.length < MINIMO_SUGERENCIA) {
      setLista(inicio())
      setDestacada(-1)
      return undefined
    }

    const controlador = new AbortController()
    setCargando(true)

    sugerencias(consulta, controlador.signal)
      .then((respuesta) => {
        setLista(respuesta.datos ?? [])
        setDestacada(-1)
      })
      .catch((error) => {
        /// Cancelar no es fallar: la petición la abortó la siguiente tecla.
        if (!fueCancelada(error)) setLista([])
      })
      .finally(() => {
        if (!controlador.signal.aborted) setCargando(false)
      })

    return () => controlador.abort()
  }, [consulta, abierto])

  /// «Lo más buscado» se pide una sola vez, al abrir por primera vez.
  const [masBuscado, setMasBuscado] = useState([])
  useEffect(() => {
    if (!abierto || masBuscado.length) return undefined
    const controlador = new AbortController()
    populares(controlador.signal)
      .then((r) => setMasBuscado(r.datos ?? []))
      .catch(() => {
        /// Sin ranking el buscador sigue sirviendo; sólo se ofrece menos.
      })
    return () => controlador.abort()
  }, [abierto, masBuscado.length])

  function inicio() {
    return [
      ...recientes().map((t) => ({ tipo: 'reciente', texto: t, ruta: `/buscar?q=${encodeURIComponent(t)}` })),
      ...masBuscado.map((p) => ({ tipo: 'popular', texto: p.termino, ruta: p.ruta })),
    ]
  }

  useEffect(() => {
    if (abierto && consulta.length < MINIMO_SUGERENCIA) setLista(inicio())
  }, [masBuscado]) // eslint-disable-line react-hooks/exhaustive-deps

  const ir = (destino) => {
    recordar(texto)
    cerrar(false)
    navegar(destino)
  }

  const alTeclear = (evento) => {
    if (evento.key === 'Escape') {
      evento.preventDefault()
      cerrar()
      return
    }

    if (evento.key === 'ArrowDown' || evento.key === 'ArrowUp') {
      evento.preventDefault()
      if (!lista.length) return
      const paso = evento.key === 'ArrowDown' ? 1 : -1
      setDestacada((i) => (i + paso + lista.length) % lista.length)
      return
    }

    if (evento.key === 'Enter') {
      evento.preventDefault()
      const elegida = lista[destacada]
      if (elegida) ir(elegida.ruta)
      else if (texto.trim()) ir(`/buscar?q=${encodeURIComponent(texto.trim())}`)
    }
  }

  return (
    <div className={`bh ${abierto ? 'is-abierto' : ''}`} ref={caja}>
      <button
        type="button"
        ref={boton}
        className="hdr__icono bh__disparador"
        aria-label="Buscar en el portal"
        aria-expanded={abierto}
        onClick={() => setAbierto(true)}
      >
        <Icon name="search" size={19} />
      </button>

      <div className="bh__campo" role="search">
        <Icon name="search" size={18} className="bh__lupa" />
        <input
          ref={campo}
          type="search"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          onKeyDown={alTeclear}
          placeholder="Sitios, eventos, recorridos…"
          aria-label="Buscar en el portal"
          aria-autocomplete="list"
          aria-controls={idLista}
          aria-activedescendant={destacada >= 0 ? `${idLista}-${destacada}` : undefined}
          role="combobox"
          aria-expanded={abierto && lista.length > 0}
          tabIndex={abierto ? 0 : -1}
        />
        {cargando ? <span className="bh__punto" aria-hidden="true" /> : null}
        <kbd className="bh__atajo" aria-hidden="true">
          Esc
        </kbd>
      </div>

      {abierto && lista.length ? (
        <ul className="bh__panel" id={idLista} role="listbox" aria-label="Sugerencias">
          {lista.map((s, i) => (
            <li
              key={`${s.tipo}-${s.texto}-${i}`}
              id={`${idLista}-${i}`}
              role="option"
              aria-selected={i === destacada}
              className={`bh__opcion ${i === destacada ? 'is-destacada' : ''}`}
              onMouseEnter={() => setDestacada(i)}
              onMouseDown={(e) => {
                /// `mousedown` y no `click`: el `blur` cerraría antes del clic.
                e.preventDefault()
                ir(s.ruta)
              }}
            >
              <Icon name={iconoDe(s)} size={17} stroke={1.6} className="bh__opcionIcono" />
              <span className="bh__opcionTexto">
                <span className="bh__opcionTitulo">{resaltar(s)}</span>
                {s.detalle ? <span className="bh__opcionNota">{s.detalle}</span> : null}
              </span>
              <span className="bh__opcionTipo">{ETIQUETAS[s.tipo] ?? ''}</span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}

const ETIQUETAS = {
  sitio: 'Sitio',
  evento: 'Evento',
  recorrido: 'Recorrido',
  comuna: 'Comuna',
  reciente: 'Reciente',
  popular: 'Popular',
}

const ICONOS = { reciente: 'clock', popular: 'trendingUp' }

const iconoDe = (s) => ICONOS[s.tipo] ?? s.icono ?? 'search'

/**
 * El servidor devuelve el texto ya partido en `partes`, marcando cuál coincide
 * con lo tecleado. Se resalta con eso y no con un `replace` local porque el
 * emparejamiento del servidor ignora tildes y el del navegador no.
 */
function resaltar(s) {
  if (!s.partes?.length) return s.texto
  return s.partes.map((p, i) =>
    p.coincide ? (
      <mark key={i} className="bh__match">
        {p.texto}
      </mark>
    ) : (
      <span key={i}>{p.texto}</span>
    ),
  )
}
