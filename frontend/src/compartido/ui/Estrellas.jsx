import Icon from './Icon.jsx'
import '../estilos/estrellas.css'

/**
 * Fila de estrellas de la valoración.
 *
 * Con `valor` pinta la calificación real: las estrellas llenas hasta el
 * redondeo y el resto vacías. Cinco estrellas llenas para un 4,3 sería mentir
 * en el dato que más pesa al elegir un sitio.
 */
export default function Estrellas({ valor = null, n = 5, size = 15 }) {
  const llenas = valor === null ? n : Math.round(Number(valor))

  return (
    <span
      className="estrellas"
      role="img"
      aria-label={valor === null ? undefined : `${String(valor).replace('.', ',')} de 5`}
    >
      {Array.from({ length: n }, (_, i) => (
        <Icon
          key={i}
          name="star"
          size={size}
          filled={i < llenas}
          style={i < llenas ? undefined : { color: 'var(--line-strong)' }}
        />
      ))}
    </span>
  )
}
