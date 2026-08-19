import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'

import Icon from './Icon.jsx'
import useEmergente from '../datos/useEmergente.js'
import '../estilos/controles.css'

const HORAS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'))

/**
 * Los minutos van de cinco en cinco. Un horario de atención no se fija a las
 * 8:07, y una lista de sesenta valores obliga a rodar la rueda para nada.
 */
const MINUTOS = Array.from({ length: 12 }, (_, i) => String(i * 5).padStart(2, '0'))

/** «14:30» → «2:30 p. m.», que es como se lee la hora en Colombia. */
export function horaLegible(hhmm) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(hhmm ?? '').trim())
  if (!m) return null
  const horas = Number(m[1])
  const sufijo = horas < 12 ? 'a. m.' : 'p. m.'
  const doce = horas % 12 === 0 ? 12 : horas % 12
  return `${doce}:${m[2]} ${sufijo}`
}

/**
 * Campo de hora con selector propio.
 *
 * El `<input type="time">` nativo se pinta distinto en cada navegador —y en
 * algunos ni siquiera existe— y obliga a escribir en el formato del sistema.
 * Aquí son dos columnas, horas y minutos, que es la forma más rápida de fijar
 * una hora con el ratón y también con las flechas del teclado.
 *
 * El valor sigue siendo `HH:MM` en 24 horas, que es lo que espera el servidor;
 * las doce horas con «a. m.» sólo son la lectura.
 *
 * @param {object}   props
 * @param {string}   props.valor      `HH:MM` o cadena vacía.
 * @param {Function} props.alCambiar  Recibe `HH:MM` o ''.
 * @param {boolean}  [props.bloqueado]
 * @param {boolean}  [props.compacto]
 */
export default function CampoHora({
  valor,
  alCambiar,
  bloqueado = false,
  compacto = true,
  aria,
  id,
}) {
  const { abierto, alternar, setAbierto, contenedor, disparador, panel, estilo } = useEmergente({
    alto: 300,
  })

  const [hora = '', minuto = ''] = String(valor ?? '').split(':')
  const columnaHoras = useRef(null)
  const columnaMinutos = useRef(null)

  /// Al abrir, la hora elegida tiene que estar a la vista: con 24 opciones, la
  /// tarde queda fuera de la ventana visible de la columna.
  useEffect(() => {
    if (!abierto) return
    for (const columna of [columnaHoras, columnaMinutos]) {
      columna.current
        ?.querySelector('[aria-selected="true"]')
        ?.scrollIntoView({ block: 'center' })
    }
  }, [abierto])

  /**
   * Elegir sólo una mitad no basta: se completa con la otra para no devolver
   * un valor a medias como «:30», que el servidor rechazaría. Los respaldos se
   * comparan con `||` y no con `??` porque el valor ausente aquí es la cadena
   * vacía, no `undefined`.
   */
  const poner = (nuevaHora, nuevoMinuto) => {
    alCambiar?.(`${nuevaHora || hora || '08'}:${nuevoMinuto || minuto || '00'}`)
  }

  return (
    <div className={`campoTiempo ${compacto ? 'campoTiempo--sm' : ''}`} ref={contenedor}>
      <button
        type="button"
        ref={disparador}
        id={id}
        className="campoTiempo__boton"
        aria-haspopup="dialog"
        aria-expanded={abierto}
        aria-label={aria}
        disabled={bloqueado}
        onClick={alternar}
      >
        <span className={`campoTiempo__valor ${valor ? '' : 'is-vacio'}`}>
          {horaLegible(valor) ?? '--:--'}
        </span>
        <Icon name="clock" size={17} stroke={1.7} className="campoTiempo__icono" />
      </button>

      {abierto
        ? createPortal(
            <div
              className="emergente"
              role="dialog"
              aria-label={aria ?? 'Elegir hora'}
              ref={panel}
              style={estilo}
            >
          <div className="reloj">
            <div className="reloj__columna">
              <span className="reloj__titulo">Hora</span>
              <div className="reloj__opciones" ref={columnaHoras} role="listbox" aria-label="Hora">
                {HORAS.map((h) => (
                  <button
                    type="button"
                    key={h}
                    role="option"
                    aria-selected={h === hora}
                    className="reloj__opcion"
                    onClick={() => poner(h, minuto || '00')}
                  >
                    {h}
                  </button>
                ))}
              </div>
            </div>

            <div className="reloj__columna">
              <span className="reloj__titulo">Min.</span>
              <div
                className="reloj__opciones"
                ref={columnaMinutos}
                role="listbox"
                aria-label="Minutos"
              >
                {MINUTOS.map((m) => (
                  <button
                    type="button"
                    key={m}
                    role="option"
                    aria-selected={m === minuto}
                    className="reloj__opcion"
                    onClick={() => {
                      poner(hora || '08', m)
                      setAbierto(false)
                    }}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="selectorFecha__pie">
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              onClick={() => {
                alCambiar?.('')
                setAbierto(false)
              }}
              disabled={!valor}
            >
              Vaciar
            </button>
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              onClick={() => setAbierto(false)}
            >
              Listo
            </button>
          </div>
            </div>,
            document.body,
          )
        : null}
    </div>
  )
}
