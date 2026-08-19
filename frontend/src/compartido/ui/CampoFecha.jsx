import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'

import Icon from './Icon.jsx'
import useEmergente from '../datos/useEmergente.js'
import '../estilos/controles.css'

const MESES = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
]

/** Iniciales en orden de lectura, empezando en lunes. */
const INICIALES = ['L', 'M', 'X', 'J', 'V', 'S', 'D']

/**
 * Fecha de hoy en formato `AAAA-MM-DD`, leída en la zona del navegador.
 *
 * `toISOString()` convertiría a UTC y en Colombia, que va cinco horas por
 * detrás, devolvería el día siguiente durante toda la tarde.
 */
const hoyLocal = () => aTexto(new Date())

function aTexto(fecha) {
  const mes = String(fecha.getMonth() + 1).padStart(2, '0')
  const dia = String(fecha.getDate()).padStart(2, '0')
  return `${fecha.getFullYear()}-${mes}-${dia}`
}

/** `AAAA-MM-DD` → Date local, sin que la zona horaria corra el día. */
function aFecha(texto) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(texto ?? ''))
  if (!m) return null
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
}

/** «12 de agosto de 2026», que es como se lee una fecha en una ficha. */
function legible(texto) {
  const f = aFecha(texto)
  if (!f) return null
  return `${f.getDate()} de ${MESES[f.getMonth()]} de ${f.getFullYear()}`
}

/**
 * Rejilla del mes: seis semanas completas, con los días de relleno del mes
 * anterior y el siguiente. Siempre seis para que el panel no cambie de alto al
 * cambiar de mes, que es un salto que se nota mucho.
 */
function semanasDe(anio, mes) {
  const primero = new Date(anio, mes, 1)
  /// `getDay` cuenta desde el domingo; la rejilla empieza en lunes.
  const desplazamiento = (primero.getDay() + 6) % 7
  const inicio = new Date(anio, mes, 1 - desplazamiento)

  return Array.from({ length: 42 }, (_, i) => {
    const dia = new Date(inicio.getFullYear(), inicio.getMonth(), inicio.getDate() + i)
    return { fecha: dia, texto: aTexto(dia), fuera: dia.getMonth() !== mes }
  })
}

/**
 * Campo de fecha con selectorFecha propio.
 *
 * El `<input type="date">` nativo abre el selectorFecha del navegador, que cambia
 * de forma y de idioma en cada uno y no admite estilos. Aquí el selectorFecha es
 * del portal, en español y con la semana empezando en lunes.
 *
 * @param {object}   props
 * @param {string}   props.valor        `AAAA-MM-DD` o cadena vacía.
 * @param {Function} props.alCambiar    Recibe `AAAA-MM-DD` o ''.
 * @param {string}   [props.minimo]     Primera fecha elegible.
 * @param {boolean}  [props.bloqueado]
 * @param {boolean}  [props.compacto]
 */
export default function CampoFecha({
  valor,
  alCambiar,
  minimo,
  bloqueado = false,
  compacto = false,
  aria,
  id,
}) {
  const { abierto, setAbierto, alternar, cerrarYVolver, contenedor, disparador, panel, estilo } =
    useEmergente({ alto: 380 })

  const elegida = aFecha(valor)
  const hoy = hoyLocal()

  const [visible, setVisible] = useState(() => elegida ?? new Date())

  /// Al reabrir se vuelve al mes de la fecha elegida, no a donde se dejó.
  useEffect(() => {
    if (abierto) setVisible(aFecha(valor) ?? new Date())
  }, [abierto, valor])

  const anio = visible.getFullYear()
  const mes = visible.getMonth()
  const dias = useMemo(() => semanasDe(anio, mes), [anio, mes])

  const mover = (meses) => setVisible(new Date(anio, mes + meses, 1))

  const elegir = (texto) => {
    alCambiar?.(texto)
    cerrarYVolver()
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
          {legible(valor) ?? 'Elegir fecha'}
        </span>
        <Icon name="calendar" size={18} stroke={1.7} className="campoTiempo__icono" />
      </button>

      {abierto
        ? createPortal(
            <div className="emergente" role="dialog" aria-label="Calendario" ref={panel} style={estilo}>
          <div className="selectorFecha">
            <div className="selectorFecha__cabecera">
              <button
                type="button"
                className="iconoBtn"
                onClick={() => mover(-1)}
                aria-label="Mes anterior"
              >
                <Icon name="chevronLeft" size={16} stroke={2} />
              </button>
              <span className="selectorFecha__mes">
                {MESES[mes]} {anio}
              </span>
              <button
                type="button"
                className="iconoBtn"
                onClick={() => mover(1)}
                aria-label="Mes siguiente"
              >
                <Icon name="chevronRight" size={16} stroke={2} />
              </button>
            </div>

            <div className="selectorFecha__semana" aria-hidden="true">
              {INICIALES.map((inicial, i) => (
                <span className="selectorFecha__inicial" key={i}>
                  {inicial}
                </span>
              ))}
            </div>

            <div className="selectorFecha__dias">
              {dias.map((d) => {
                const deshabilitado = Boolean(minimo && d.texto < minimo)
                return (
                  <button
                    type="button"
                    key={d.texto}
                    className={[
                      'selectorFecha__dia',
                      d.fuera ? 'is-fuera' : '',
                      d.texto === hoy ? 'is-hoy' : '',
                      d.texto === valor ? 'is-elegido' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    disabled={deshabilitado}
                    aria-current={d.texto === hoy ? 'date' : undefined}
                    aria-label={legible(d.texto)}
                    onClick={() => elegir(d.texto)}
                  >
                    {d.fecha.getDate()}
                  </button>
                )
              })}
            </div>

            <div className="selectorFecha__pie">
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={() => elegir('')}
                disabled={!valor}
              >
                Vaciar
              </button>
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={() => elegir(hoy)}
                disabled={Boolean(minimo && hoy < minimo)}
              >
                Hoy
              </button>
            </div>
          </div>
            </div>,
            document.body,
          )
        : null}
    </div>
  )
}

export { aTexto as fechaATexto, legible as fechaLegible, hoyLocal }
