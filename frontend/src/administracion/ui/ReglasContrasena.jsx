import Icon from '@/compartido/ui/Icon.jsx'
import { REGLAS_CONTRASENA } from '../datos/acceso.js'

/**
 * Requisitos de la contraseña, marcándose mientras se escribe.
 *
 * Enseñarlos desde el principio y en vivo evita el peor final posible: pulsar
 * «guardar», que el servidor rechace la contraseña y tener que adivinar cuál
 * de las tres reglas falló.
 */
export default function ReglasContrasena({ valor = '' }) {
  return (
    <ul className="reglasClave">
      {REGLAS_CONTRASENA.map((r) => {
        const cumple = r.cumple(valor)
        return (
          <li key={r.texto} className={cumple ? 'is-ok' : ''}>
            <Icon name={cumple ? 'checkCircle' : 'minus'} size={15} stroke={1.9} />
            {r.texto}
          </li>
        )
      })}
    </ul>
  )
}
