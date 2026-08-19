import { Link } from 'react-router-dom'
import Icon from '@/compartido/ui/Icon.jsx'
import '@/compartido/estilos/estado-pagina.css'

/** 21 Error 404 — reconstruida. */
export default function NoEncontrado() {
  return (
    <div className="page">
      <section className="shell estado">
        <p className="estado__codigo">404</p>
        <h1 className="estado__titulo">Esta página se nos perdió</h1>
        <p className="estado__texto">
          El enlace que seguiste no existe o el contenido se movió. Prueba desde el buscador o
          vuelve al inventario de sitios.
        </p>

        <div className="estado__acciones">
          <Link to="/" className="btn btn--green btn--lg">
            Ir a la portada
          </Link>
          <Link to="/buscar" className="btn btn--ghost btn--lg">
            <Icon name="search" size={18} />
            Buscar en el portal
          </Link>
          <Link to="/mapa-del-sitio" className="btn btn--ghost btn--lg">
            Mapa del sitio
          </Link>
        </div>
      </section>
    </div>
  )
}
