import { Link } from 'react-router-dom'
import Icon from '@/compartido/ui/Icon.jsx'
import { NAV } from '../datos/navegacion.js'
import '../estilos/menu-completo.css'
import '@/compartido/estilos/desplegables.css'
import '../estilos/mapa-del-sitio.css'

/** 17 Menú completo — reconstruida a partir de los desplegables del header. */
export default function MenuCompleto() {
  return (
    <div className="page">
      <section className="shell page-head" style={{ paddingBottom: 120 }}>
        <p className="t-eyebrow" style={{ marginBottom: 14 }}>
          Menú
        </p>
        <h1 className="t-h1" style={{ maxWidth: '16ch', marginBottom: 48 }}>
          El portal completo
        </h1>

        <div className="megamenu">
          {NAV.map((grupo) => (
            <div key={grupo.label}>
              <p className="mapaSitio__grupo">{grupo.label}</p>
              <div className="stack">
                {grupo.items.map((item) => (
                  <Link key={item.to + item.titulo} to={item.to} className="megamenu__enlace">
                    <span className="ddl__titulo">{item.titulo}</span>
                    <span className="ddl__nota">{item.nota}</span>
                  </Link>
                ))}
                {grupo.pie ? (
                  <Link to={grupo.pie.to} className="megamenu__enlace" style={{ color: 'var(--blue)' }}>
                    <span className="row" style={{ gap: 8, fontWeight: 600, fontSize: 15 }}>
                      {grupo.pie.titulo}
                      <Icon name="arrowRight" size={15} stroke={1.8} />
                    </span>
                  </Link>
                ) : null}
              </div>
            </div>
          ))}
        </div>

        <div className="row" style={{ gap: 12, marginTop: 32, flexWrap: 'wrap' }}>
          <Link to="/planea" className="btn btn--green btn--lg">
            Planea tu visita
          </Link>
          <Link to="/buscar" className="btn btn--ghost btn--lg">
            <Icon name="search" size={18} />
            Buscar en el portal
          </Link>
        </div>
      </section>
    </div>
  )
}
