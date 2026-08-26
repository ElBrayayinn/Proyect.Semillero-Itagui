import { useState } from 'react'

import { imagen as resolverImagen } from '../datos/api.js'
import '../estilos/image-slot.css'

/**
 * Equivalente React de `<image-slot>` del diseño original.
 *
 * En el canvas de Claude Design, `<image-slot>` es un hueco rellenable: muestra
 * la fotografía si existe y, si no, un marcador con el pie de foto. Aquí hace lo
 * mismo — intenta cargar `/assets/<archivo>` y, si el PNG no está, cae en un
 * marcador degradado con el texto del `placeholder`.
 *
 * Para usar las fotos reales basta con dejarlas en `frontend/public/assets/`
 * con el mismo nombre que trae el diseño (`parque.png`, `mirador.png`, …).
 *
 * Dos cosas se resuelven aquí y no en cada vista:
 *
 *  · **La ruta.** Lo que empieza por `/almacen` lo sirve la API, no el portal,
 *    así que pasa por `api.imagen()`. Como es el único componente que pinta
 *    fotografías, hacerlo aquí evita que cada tarjeta tenga que acordarse.
 *  · **Los datos que faltan.** El texto alternativo de la base es opcional, y
 *    una ficha sin él no puede tumbar la página.
 */

/** Tono estable por nombre de archivo: la misma foto siempre tiene el mismo gris. */
function toneOf(referencia) {
  const src = String(referencia ?? '')
  let hash = 0
  for (let i = 0; i < src.length; i++) hash = (hash * 31 + src.charCodeAt(i)) | 0
  const h = 195 + (Math.abs(hash) % 40) // azul-verdoso frío, como los rellenos del diseño
  const s = 6 + (Math.abs(hash >> 3) % 8)
  const l = 56 + (Math.abs(hash >> 7) % 10)
  return {
    from: `hsl(${h} ${s}% ${l}%)`,
    to: `hsl(${h + 12} ${s + 3}% ${l - 14}%)`,
  }
}

export default function ImageSlot({
  src,
  placeholder = '',
  alt,
  radius,
  className = '',
  style,
  eager = false,
}) {
  const fuente = resolverImagen(src) || null
  const rotulo = String(placeholder ?? '')

  // Se guarda *qué* fuente falló, no un simple «falló»: cuando la tarjeta
  // cambia de fotografía —al pasar de página, o al elegir otra en el panel— el
  // marcador de la anterior no puede quedarse encima de la nueva.
  const [rota, setRota] = useState(null)
  const vacio = !fuente || rota === fuente

  const tone = toneOf(fuente || rotulo)

  const box = {
    borderRadius: radius,
    ...style,
  }

  if (vacio) {
    return (
      <div
        className={`imgslot imgslot--empty ${className}`}
        style={{ ...box, '--slot-from': tone.from, '--slot-to': tone.to }}
        role="img"
        aria-label={alt || rotulo || 'Fotografía pendiente'}
      >
        <svg
          className="imgslot__icon"
          width="40"
          height="40"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.1"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <rect x="3" y="4" width="18" height="16" rx="3" />
          <circle cx="8.5" cy="9.5" r="1.6" />
          <path d="M21 15.5 16 10l-6.5 7" />
        </svg>
        {rotulo ? <span className="imgslot__caption">{rotulo}</span> : null}
      </div>
    )
  }

  return (
    <img
      className={`imgslot ${className}`}
      style={box}
      src={fuente}
      alt={alt ?? rotulo.replace(/^Foto:\s*/, '')}
      loading={eager ? 'eager' : 'lazy'}
      fetchPriority={eager ? 'high' : undefined}
      decoding="async"
      onError={() => setRota(fuente)}
    />
  )
}
