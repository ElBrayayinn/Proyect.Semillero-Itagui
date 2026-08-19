import { Link } from 'react-router-dom'
import { MAPA_SITIO } from '../datos/navegacion.js'
import '../estilos/mapa-del-sitio.css'

/** 16 Mapa del sitio — reconstruida. Todas las secciones del portal. */
export default function MapaSitio() {
  return (
    <div className="page">
      <section className="shell page-head">
        <p className="t-eyebrow" style={{ marginBottom: 14 }}>
          Mapa del sitio
        </p>
        <div className="cabecera">
          <h1 className="t-h1">Todo el portal en una página</h1>
          <p className="t-sub" style={{ lineHeight: 1.65, marginBottom: 10 }}>
            El flujo completo de navegación: desde la portada hasta los trámites, incluidas las
            fichas de sitio, los recorridos y la agenda cultural.
          </p>
        </div>
      </section>

      <section className="shell" style={{ paddingTop: 56 }}>
        <div className="mapaSitio">
          {MAPA_SITIO.map((col) => (
            <div className="mapaSitio__col" key={col.grupo}>
              <p className="mapaSitio__grupo">{col.grupo}</p>
              <div className="mapaSitio__lista">
                {col.enlaces.map((e) => (
                  <Link key={e.to + e.label} to={e.to}>
                    {e.label}
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="shell section--tight">
        <div className="mapaSitio">
          <div className="mapaSitio__col">
            <p className="mapaSitio__grupo">Componentes</p>
            <div className="mapaSitio__lista">
              <Link to="/componentes/header">HeaderPrincipal</Link>
              <Link to="/componentes/subnav">Subnavegación</Link>
              <Link to="/componentes/buscador">Buscador</Link>
              <Link to="/menu">Menú completo</Link>
            </div>
          </div>
          <div className="mapaSitio__col">
            <p className="mapaSitio__grupo">Estados</p>
            <div className="mapaSitio__lista">
              <Link to="/carga">Carga</Link>
              <Link to="/confirmacion">Confirmación</Link>
              <Link to="/404">Error 404</Link>
            </div>
          </div>
          <div className="mapaSitio__col">
            <p className="mapaSitio__grupo">Administración</p>
            <div className="mapaSitio__lista">
              <Link to="/admin/acceso">Acceso al panel</Link>
              <Link to="/admin">Resumen</Link>
              <Link to="/admin/anuncios">Anuncios de portada</Link>
              <Link to="/admin/solicitudes">Solicitudes</Link>
              <Link to="/admin/pqrs">PQRS</Link>
            </div>
          </div>
          <div className="mapaSitio__col">
            <p className="mapaSitio__grupo">Referencia</p>
            <div className="mapaSitio__lista">
              <Link to="/pantallas">Índice de pantallas</Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
