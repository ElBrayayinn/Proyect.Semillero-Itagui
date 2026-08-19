import '../estilos/controles.css'

/**
 * Casilla de verificación del portal.
 *
 * Es el `<input type="checkbox">` de siempre con la apariencia quitada y la
 * marca puesta de fondo, no un `<div>` que finge serlo. Eso conserva gratis lo
 * que un sustituto casero tendría que reimplementar y casi nunca reimplementa
 * bien: foco con tabulador, barra espaciadora, estado para los lectores de
 * pantalla, envío dentro de un formulario y el modo de alto contraste.
 *
 * @param {object}   props
 * @param {boolean}  props.marcada
 * @param {Function} props.alCambiar   Recibe el booleano nuevo.
 * @param {string}   [props.etiqueta]  Texto a la derecha.
 * @param {string}   [props.nota]      Segunda línea, en gris.
 * @param {boolean}  [props.bloqueada]
 * @param {string}   [props.aria]      Etiqueta accesible si no hay texto.
 */
export default function Casilla({
  marcada,
  alCambiar,
  etiqueta,
  nota,
  bloqueada = false,
  aria,
  ...resto
}) {
  return (
    <label className={`casilla ${bloqueada ? 'is-bloqueada' : ''}`}>
      <input
        type="checkbox"
        className="casilla__input"
        checked={Boolean(marcada)}
        onChange={(e) => alCambiar?.(e.target.checked)}
        disabled={bloqueada}
        aria-label={etiqueta ? undefined : aria}
        {...resto}
      />
      {etiqueta || nota ? (
        <span className="casilla__texto">
          {etiqueta ? <span className="casilla__etiqueta">{etiqueta}</span> : null}
          {nota ? <span className="casilla__nota">{nota}</span> : null}
        </span>
      ) : null}
    </label>
  )
}
