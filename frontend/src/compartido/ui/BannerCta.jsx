import { Link } from 'react-router-dom'
import '../estilos/banner-cta.css'

/**
 * Bloque azul de cierre de sección. `alto` usa la variante de la portada
 * (96px de padding y titular a 64px).
 */
export default function BannerCta({ titulo, texto, accion, to, alto = false }) {
  return (
    <div className={`cta ${alto ? 'cta--alto' : ''}`}>
      <div>
        <h2 className="cta__titulo">{titulo}</h2>
        <p className="cta__texto">{texto}</p>
      </div>
      <Link to={to} className="btn btn--green btn--lg" style={{ flex: '0 0 auto' }}>
        {accion}
      </Link>
    </div>
  )
}
