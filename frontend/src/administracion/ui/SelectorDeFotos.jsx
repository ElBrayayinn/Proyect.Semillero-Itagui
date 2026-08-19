import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

import ImageSlot from '@/compartido/ui/ImageSlot.jsx'
import Icon from '@/compartido/ui/Icon.jsx'
import api from '@/compartido/datos/api.js'
import useConsulta from '@/compartido/datos/useConsulta.js'
import useAccion from '@/compartido/datos/useAccion.js'
import useDebounce from '@/compartido/datos/useDebounce.js'
import { Bloque, Girador, Pildora } from '@/estados/ui/Esqueleto.jsx'
import { listarMedia, subirArchivos } from '../datos/panel.js'
import '../estilos/panel.css'

/**
 * Banco de fotografías, en una ventana sobre la página.
 *
 * Va en modal y no empujando el contenido hacia abajo por una razón práctica:
 * se abre desde un formulario a media pantalla, y un panel que aparece al
 * final obliga a bajar, elegir y volver a subir para ver el resultado. Aquí la
 * elección ocurre encima de lo que se estaba editando.
 *
 * Las fotos se agrupan por fecha de subida, con las últimas arriba. En un
 * banco que crece sin parar, lo que alguien busca casi siempre es lo que acaba
 * de subir; una rejilla plana de doscientos archivos no ayuda a encontrarlo.
 *
 * @param {object}   props
 * @param {number[]} props.yaElegidas  Ids que no se ofrecen por estar ya en uso.
 * @param {boolean}  props.unaSola     Portada: elegir una reemplaza la anterior.
 * @param {string}   props.carpeta     Subcarpeta del almacén donde archivar.
 * @param {Function} props.alElegir    Recibe la lista de medios elegidos.
 * @param {Function} props.cerrar
 */
export default function SelectorDeFotos({
  yaElegidas = [],
  unaSola = false,
  carpeta = 'panel',
  titulo = 'Fotografías del banco',
  alElegir,
  cerrar,
}) {
  const [seleccion, setSeleccion] = useState([])
  const [pagina, setPagina] = useState(1)
  const [texto, setTexto] = useState('')
  const q = useDebounce(texto)

  const dialogo = useRef(null)
  const entrada = useRef(null)
  /// A quién devolverle el foco al cerrar: lo normal es el botón que abrió.
  const origenDelFoco = useRef(null)

  const consulta = useConsulta(
    useCallback(
      (senal) => listarMedia({ tipo: 'FOTOGRAFIA', q, pagina, limite: 30 }, senal),
      [q, pagina],
    ),
    [q, pagina],
  )

  const subida = useAccion(subirArchivos)

  const disponibles = (consulta.datos?.datos ?? []).filter((m) => !yaElegidas.includes(m.id))
  const paginacion = consulta.datos?.paginacion

  /// Las fotos ya llegan de la más nueva a la más vieja; aquí sólo se cortan
  /// en tramos con un rótulo legible, sin reordenar nada.
  const grupos = useMemo(() => agruparPorFecha(disponibles), [disponibles])

  // Mientras el banco está abierto, la página de detrás no se desplaza: con el
  // modal encima, mover el fondo con la rueda desorienta.
  useEffect(() => {
    origenDelFoco.current = document.activeElement
    const overflowPrevio = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    dialogo.current?.focus()

    return () => {
      document.body.style.overflow = overflowPrevio
      origenDelFoco.current?.focus?.()
    }
  }, [])

  useEffect(() => {
    const alTeclear = (evento) => {
      if (evento.key === 'Escape') {
        evento.stopPropagation()
        cerrar()
        return
      }

      // El tabulador no debe salirse del diálogo: fuera hay un formulario
      // entero que en este momento no se puede tocar.
      if (evento.key !== 'Tab') return
      const focales = dialogo.current?.querySelectorAll(
        'button:not([disabled]), input:not([disabled]), [href], [tabindex]:not([tabindex="-1"])',
      )
      if (!focales?.length) return
      const primero = focales[0]
      const ultimo = focales[focales.length - 1]
      if (evento.shiftKey && document.activeElement === primero) {
        evento.preventDefault()
        ultimo.focus()
      } else if (!evento.shiftKey && document.activeElement === ultimo) {
        evento.preventDefault()
        primero.focus()
      }
    }

    document.addEventListener('keydown', alTeclear, true)
    return () => document.removeEventListener('keydown', alTeclear, true)
  }, [cerrar])

  const alternar = (medio) => {
    if (unaSola) {
      setSeleccion((s) => (s[0]?.id === medio.id ? [] : [medio]))
      return
    }
    setSeleccion((s) =>
      s.some((m) => m.id === medio.id) ? s.filter((m) => m.id !== medio.id) : [...s, medio],
    )
  }

  const subir = async (archivos) => {
    if (!archivos.length) return
    const respuesta = await subida.ejecutar(archivos, { carpeta })
    /// Lo recién subido queda elegido: es lo que se venía a hacer.
    if (respuesta?.datos?.length) {
      setSeleccion((s) => (unaSola ? [respuesta.datos[0]] : [...s, ...respuesta.datos]))
      setPagina(1)
      consulta.recargar()
    }
  }

  return createPortal(
    <div className="modal" role="presentation" onMouseDown={(e) => e.target === e.currentTarget && cerrar()}>
      <div
        className="modal__caja"
        role="dialog"
        aria-modal="true"
        aria-label={titulo}
        ref={dialogo}
        tabIndex={-1}
      >
        <div className="modal__cabecera">
          <h2 className="panel__titulo">{titulo}</h2>
          <button type="button" className="iconoBtn" onClick={cerrar} aria-label="Cerrar el banco">
            <Icon name="close" size={17} stroke={2} />
          </button>
        </div>

        <div className="modal__barra">
          <div className="toolbar__buscar" style={{ flex: 1 }}>
            <Icon name="search" size={18} style={{ color: 'var(--muted)', flex: '0 0 auto' }} />
            <input
              type="search"
              value={texto}
              onChange={(e) => {
                setTexto(e.target.value)
                setPagina(1)
              }}
              placeholder="Buscar por nombre o descripción…"
              aria-label="Buscar en el banco"
            />
            <Pildora texto="Buscando…" visible={consulta.refrescando} />
          </div>

          <button
            type="button"
            className="btn btn--green btn--sm"
            onClick={() => entrada.current?.click()}
            disabled={subida.enCurso}
          >
            {subida.enCurso ? <Girador /> : <Icon name="upload" size={16} stroke={1.8} />}
            {subida.enCurso ? 'Subiendo…' : 'Subir del equipo'}
          </button>
          <input
            ref={entrada}
            type="file"
            multiple={!unaSola}
            accept="image/*"
            hidden
            onChange={(e) => {
              subir(Array.from(e.target.files ?? []).slice(0, 15))
              /// Sin esto, volver a elegir el mismo archivo no dispara `change`.
              e.target.value = ''
            }}
          />
        </div>

        {subida.error ? (
          <p className="pnl__aviso" role="alert" style={{ margin: '0 24px' }}>
            <Icon name="alert" size={17} stroke={1.7} />
            <span>{subida.error.message}</span>
          </p>
        ) : null}

        <div
          className="modal__cuerpo"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault()
            subir(Array.from(e.dataTransfer.files ?? []).slice(0, 15))
          }}
        >
          {consulta.cargando ? (
            <Bloque alto={320} radio={12} />
          ) : grupos.length ? (
            grupos.map((grupo) => (
              <section key={grupo.clave} style={{ marginBottom: 28 }}>
                <h3 className="modal__grupo">{grupo.titulo}</h3>
                <div className="medios" style={{ gridTemplateColumns: 'repeat(5, 1fr)' }}>
                  {grupo.fotos.map((m) => {
                    const elegida = seleccion.some((s) => s.id === m.id)
                    return (
                      <button
                        type="button"
                        className="medio"
                        key={m.id}
                        onClick={() => alternar(m)}
                        aria-pressed={elegida}
                        style={{ outline: elegida ? '3px solid var(--green)' : undefined }}
                      >
                        <ImageSlot
                          src={api.archivo(m.miniatura ?? m.url)}
                          placeholder={m.nombreArchivo}
                        />
                        {elegida ? (
                          <span className="medio__elegida">
                            <Icon name="check" size={14} stroke={3} />
                          </span>
                        ) : null}
                        <span className="medio__pie">
                          {m.alt ?? m.nombreArchivo}
                          <br />
                          <span style={{ opacity: 0.7 }}>{m.peso}</span>
                        </span>
                      </button>
                    )
                  })}
                </div>
              </section>
            ))
          ) : (
            <p className="t-small">
              {q
                ? 'Ninguna fotografía coincide con esa búsqueda.'
                : 'No queda ninguna fotografía por añadir. Sube una con el botón de arriba o arrastrándola aquí.'}
            </p>
          )}
        </div>

        <div className="modal__pie">
          <span className="t-small">
            {seleccion.length
              ? `${seleccion.length} ${seleccion.length === 1 ? 'elegida' : 'elegidas'}`
              : 'Arrastra archivos aquí para subirlos'}
          </span>

          <div className="pnl__acciones">
            {paginacion && paginacion.totalPaginas > 1 ? (
              <>
                <button
                  type="button"
                  className="btn btn--ghost btn--sm"
                  disabled={pagina <= 1}
                  onClick={() => setPagina(pagina - 1)}
                >
                  Anterior
                </button>
                <span className="t-small">
                  {paginacion.pagina} / {paginacion.totalPaginas}
                </span>
                <button
                  type="button"
                  className="btn btn--ghost btn--sm"
                  disabled={pagina >= paginacion.totalPaginas}
                  onClick={() => setPagina(pagina + 1)}
                >
                  Siguiente
                </button>
              </>
            ) : null}
            <button type="button" className="btn btn--ghost btn--sm" onClick={cerrar}>
              Cancelar
            </button>
            <button
              type="button"
              className="btn btn--green btn--sm"
              onClick={() => alElegir(seleccion)}
              disabled={!seleccion.length}
            >
              {unaSola ? 'Usar esta' : `Añadir ${seleccion.length || ''}`}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  )
}

const MESES = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
]

/**
 * Corta la lista en tramos por fecha de subida.
 *
 * Lo reciente se rotula por día —«hoy», «ayer»— porque es lo que se busca por
 * memoria inmediata; lo viejo, por mes, que es como se recuerda pasada una
 * semana. La lista ya viene ordenada del servidor, así que aquí no se reordena
 * nada: sólo se agrupa lo consecutivo.
 */
function agruparPorFecha(fotos) {
  const hoy = new Date()
  const ayer = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() - 1)
  const mismoDia = (a, b) =>
    a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()

  const grupos = []
  for (const foto of fotos) {
    const fecha = foto.subidoEl ? new Date(foto.subidoEl) : null

    let clave = 'sin-fecha'
    let titulo = 'Sin fecha de subida'
    if (fecha && !Number.isNaN(fecha.getTime())) {
      if (mismoDia(fecha, hoy)) {
        clave = 'hoy'
        titulo = 'Subidas hoy'
      } else if (mismoDia(fecha, ayer)) {
        clave = 'ayer'
        titulo = 'Subidas ayer'
      } else {
        clave = `${fecha.getFullYear()}-${fecha.getMonth()}`
        titulo = `${MESES[fecha.getMonth()]} de ${fecha.getFullYear()}`
        titulo = titulo.charAt(0).toUpperCase() + titulo.slice(1)
      }
    }

    const ultimo = grupos[grupos.length - 1]
    if (ultimo?.clave === clave) ultimo.fotos.push(foto)
    else grupos.push({ clave, titulo, fotos: [foto] })
  }

  return grupos
}
