import Icon from '@/compartido/ui/Icon.jsx'
import '../estilos/esqueleto.css'

/**
 * Las cuatro formas de esperar que define el diseño.
 *
 * La regla que las separa no es estética sino de información: el esqueleto
 * dice «esto va a tener esta forma», el spinner del botón dice «lo que
 * pulsaste está en camino», la barra dice «falta esto», y la píldora dice «lo
 * que ves sigue valiendo mientras busco». Un spinner solo no dice ninguna de
 * las cuatro cosas, y por eso el diseño lo prohíbe para la carga de contenido.
 *
 * Todos los esqueletos son `aria-hidden` y van dentro de una región con
 * `aria-busy`: un lector de pantalla no debe leer catorce cajas grises.
 */

/** Bloque gris con el pulso de 1,4 s. */
export function Bloque({ alto = 16, ancho = '100%', radio = 'var(--r-sm)', estilo }) {
  return <span className="sk esq__bloque" style={{ height: alto, width: ancho, borderRadius: radio, ...estilo }} />
}

/** Renglones de texto. El último sale corto, como un párrafo de verdad. */
export function Lineas({ cantidad = 3, alto = 12 }) {
  return (
    <span className="esq__lineas">
      {Array.from({ length: cantidad }, (_, i) => (
        <Bloque key={i} alto={alto} ancho={i === cantidad - 1 ? '62%' : '100%'} />
      ))}
    </span>
  )
}

/** Mosaico de sitios: conserva los tamaños desiguales del explorador. */
export function EsqueletoMosaico({ cantidad = 8 }) {
  const TRAMOS = [
    { col: 2, row: 2 },
    { col: 2, row: 1 },
    { col: 1, row: 1 },
    { col: 1, row: 1 },
    { col: 1, row: 2 },
    { col: 2, row: 1 },
    { col: 1, row: 1 },
    { col: 1, row: 1 },
  ]

  return (
    <div className="esq__mosaico" aria-hidden="true">
      {Array.from({ length: cantidad }, (_, i) => {
        const tramo = TRAMOS[i % TRAMOS.length]
        return (
          <span
            key={i}
            className="sk"
            style={{ gridColumn: `span ${tramo.col}`, gridRow: `span ${tramo.row}`, borderRadius: 24 }}
          />
        )
      })}
    </div>
  )
}

/** Rejilla de tarjetas iguales: agenda, recorridos, galería, dormir y comer. */
export function EsqueletoTarjetas({ cantidad = 6, alto = 300, columnas = 3 }) {
  return (
    <div className="esq__tarjetas" style={{ '--esq-columnas': columnas }} aria-hidden="true">
      {Array.from({ length: cantidad }, (_, i) => (
        <span key={i} className="esq__tarjeta">
          <Bloque alto={alto * 0.62} radio={20} />
          <Bloque alto={13} ancho="38%" />
          <Bloque alto={20} ancho="82%" />
          <Lineas cantidad={2} />
        </span>
      ))}
    </div>
  )
}

/** Ficha larga: hero, cuerpo y tarjeta lateral, en la proporción de la ficha real. */
export function EsqueletoFicha() {
  return (
    <div className="esq__ficha" aria-hidden="true">
      <Bloque alto={380} radio={28} estilo={{ gridColumn: '1 / -1' }} />
      <span className="esq__cuerpo">
        <Bloque alto={14} ancho="30%" />
        <Bloque alto={40} ancho="70%" radio={12} />
        <Lineas cantidad={5} />
        <Lineas cantidad={4} />
      </span>
      <span className="esq__lateral">
        <Bloque alto={220} radio={20} />
        <Bloque alto={160} radio={20} />
      </span>
    </div>
  )
}

/** Tabla del panel, con su cabecera y sus filas. */
export function EsqueletoTabla({ filas = 8, columnas = 5 }) {
  return (
    <div className="esq__tabla" style={{ '--esq-columnas': columnas }} aria-hidden="true">
      {Array.from({ length: (filas + 1) * columnas }, (_, i) => (
        <Bloque key={i} alto={i < columnas ? 12 : 18} ancho={i % columnas === 0 ? '80%' : '55%'} />
      ))}
    </div>
  )
}

/** Spinner pequeño para dentro de un botón. Nunca para cargar contenido. */
export function Girador({ tamano = 16 }) {
  return (
    <span className="spin esq__girador" aria-hidden="true">
      <Icon name="refresh" size={tamano} stroke={2} />
    </span>
  )
}

/** Barra de progreso. Con `porcentaje` es real; sin él, indeterminada. */
export function Barra({ porcentaje = null, etiqueta }) {
  const determinada = typeof porcentaje === 'number'

  return (
    <div
      className="esq__barra"
      role="progressbar"
      aria-label={etiqueta ?? 'Progreso'}
      aria-valuenow={determinada ? Math.round(porcentaje) : undefined}
      aria-valuemin={determinada ? 0 : undefined}
      aria-valuemax={determinada ? 100 : undefined}
    >
      <div
        className={`esq__relleno ${determinada ? '' : 'bar'}`}
        style={determinada ? { width: `${Math.min(100, Math.max(0, porcentaje))}%` } : undefined}
      />
    </div>
  )
}

/**
 * Píldora en línea: «Buscando sitios…» sobre contenido que sigue siendo válido.
 * `role="status"` para que el lector de pantalla lo anuncie sin robar el foco.
 */
export function Pildora({ texto = 'Buscando…', visible = true }) {
  if (!visible) return null

  return (
    <span className="esq__pildora" role="status">
      <Girador tamano={14} />
      {texto}
    </span>
  )
}

export default Bloque
