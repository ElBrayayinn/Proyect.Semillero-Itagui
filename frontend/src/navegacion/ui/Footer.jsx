import { Link } from 'react-router-dom'

import Icon from '@/compartido/ui/Icon.jsx'
import useConsulta from '@/compartido/datos/useConsulta.js'
import { usePortal } from '@/compartido/datos/PortalContexto.jsx'
import { Lineas } from '@/estados/ui/Esqueleto.jsx'
import { leerPieDePagina } from '@/ciudad/datos/ciudad.js'
import '../estilos/footer.css'

/**
 * Pie de página.
 *
 * Las columnas de enlaces, los textos legales y los datos de contacto salen del
 * panel: son lo que más cambia de un portal municipal —un teléfono nuevo, una
 * ley que se cita— y lo que peor envejece si se escribe en el código.
 *
 * Si la consulta falla, el pie se dibuja igual con lo mínimo. Un fallo de red
 * no puede dejar al visitante sin la salida a PQRS ni sin el aviso de datos.
 */
export default function Footer() {
  const { configuracion } = usePortal()
  const consulta = useConsulta(leerPieDePagina, [])

  const columnas = consulta.datos?.bloques?.enlaces?.columnas ?? []
  const legales = consulta.datos?.bloques?.legal?.textos ?? []
  const institucion = configuracion?.datosInstitucionales
  const anio = new Date().getFullYear()

  return (
    <footer className="ft">
      <div className="shell ft__inner">
        <div className="ft__marca">
          <Link to="/" className="ft__logo">
            <span className="ft__mark">
              <Icon name="logo" size={17} stroke={2} />
            </span>
            <span>{institucion?.nombrePortal ?? 'Turismo Itagüí'}</span>
          </Link>
          <p className="ft__bajada">
            Portal oficial de turismo del municipio de Itagüí. Inventario verificado por la{' '}
            {institucion?.dependencia ?? 'Secretaría de Turismo y Desarrollo Económico'}.
          </p>
          {institucion ? (
            <p className="ft__contacto">
              {institucion.direccion}
              <br />
              {institucion.telefono} · {institucion.correo}
              <br />
              {institucion.horarioAtencion}
            </p>
          ) : null}
        </div>

        <nav className="ft__grid" aria-label="Pie de página">
          {consulta.cargando ? (
            <Lineas cantidad={5} alto={12} />
          ) : (
            columnas.map((col) => (
              <div key={col.titulo}>
                <p className="ft__grupo">{col.titulo}</p>
                <ul className="ft__lista">
                  {col.enlaces.map((e) => (
                    <li key={e.url + e.texto}>
                      <Link to={e.url}>{e.texto}</Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))
          )}
        </nav>
      </div>

      {legales.length ? (
        <div className="shell ft__avisos">
          {legales.map((t) => (
            <div key={t.titulo}>
              <p className="ft__avisoTitulo">{t.titulo}</p>
              <p className="ft__avisoTexto">{t.cuerpo}</p>
            </div>
          ))}
        </div>
      ) : null}

      <div className="shell ft__legal">
        <p>
          © {anio} Alcaldía de Itagüí
          {institucion?.nit ? ` · NIT ${institucion.nit}` : ''}. Todos los derechos reservados.
        </p>
        <p className="ft__legalEnlaces">
          <Link to="/contacto">PQRS</Link>
          <span aria-hidden="true">·</span>
          {/* La consulta del radicado va en el pie a propósito: se busca meses
              después de radicar, cuando ya nadie recuerda por dónde entró. */}
          <Link to="/consulta">Consultar un trámite</Link>
          <span aria-hidden="true">·</span>
          <Link to="/mapa-del-sitio">Mapa del sitio</Link>
          <span aria-hidden="true">·</span>
          <Link to="/admin/acceso">Panel administrativo</Link>
        </p>
      </div>
    </footer>
  )
}
