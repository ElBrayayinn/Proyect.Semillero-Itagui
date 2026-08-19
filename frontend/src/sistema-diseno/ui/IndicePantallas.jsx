import { Link } from 'react-router-dom'
import '../estilos/indice-pantallas.css'

/**
 * Índice de las 37 vistas del diseño y su ruta en este frontend. Sustituye a la
 * barra flotante de navegación del canvas, que era herramienta de diseño y no
 * parte del producto.
 *
 * `fiel` = implementada desde el `.dc.html`.
 * `reconstruida` = el archivo fuente está truncado; compuesta con el mismo
 * sistema de diseño a partir de los menús, los rótulos y el AdminSidebar.
 */
const PANTALLAS = [
  { n: '—', label: 'Header', to: '/componentes/header', fiel: true },
  { n: '01', label: 'Portada', to: '/', fiel: true },
  { n: '02', label: 'Sitios', to: '/sitios', fiel: true },
  { n: '03', label: 'Ficha', to: '/sitios/parque-ditaires', fiel: true },
  { n: '04', label: 'Mapa', to: '/mapa', fiel: true },
  { n: '05', label: 'Recorridos', to: '/recorridos', fiel: true },
  { n: '06', label: 'Recorrido', to: '/recorridos/itagui-de-puertas-abiertas', fiel: true },
  { n: '07', label: 'Agenda', to: '/agenda', fiel: true },
  { n: '08', label: 'Evento', to: '/agenda/noche-de-trova-en-el-atrio', fiel: true },
  { n: '09', label: 'Conoce', to: '/conoce', fiel: true },
  { n: '10', label: 'Planea', to: '/planea', fiel: true },
  { n: '11', label: 'Dormir y comer', to: '/dormir-y-comer', fiel: true },
  { n: '12', label: 'Registrar', to: '/registrar', parcial: true },
  { n: '13', label: 'Búsqueda', to: '/buscar' },
  { n: '14', label: 'Contacto', to: '/contacto' },
  { n: '15', label: 'Galería', to: '/galeria' },
  { n: '16', label: 'Flujo / mapa del sitio', to: '/mapa-del-sitio' },
  { n: '17', label: 'Menú', to: '/menu' },
  { n: '18', label: 'Buscador', to: '/componentes/buscador' },
  { n: '19', label: 'Subnav', to: '/componentes/subnav' },
  { n: '20', label: 'Carga', to: '/carga' },
  { n: '21', label: 'Error 404', to: '/404' },
  { n: '22', label: 'Confirmación', to: '/confirmacion' },
  { n: '23', label: 'Mi recorrido', to: '/mi-recorrido' },
  { n: '24', label: 'Acceso', to: '/admin/acceso' },
  { n: '25', label: 'Resumen', to: '/admin' },
  { n: '26', label: 'Sitios (admin)', to: '/admin/sitios' },
  { n: '27', label: 'Editor de ficha', to: '/admin/sitios/parque-ditaires' },
  { n: '28', label: 'Solicitudes', to: '/admin/solicitudes' },
  { n: '29', label: 'Verificación', to: '/admin/solicitudes/2026-TUR-004182' },
  { n: '30', label: 'Eventos (admin)', to: '/admin/eventos' },
  { n: '31', label: 'Editor de evento', to: '/admin/eventos/noche-de-trova-en-el-atrio' },
  { n: '32', label: 'Recorridos (admin)', to: '/admin/recorridos' },
  { n: '33', label: 'Multimedia', to: '/admin/multimedia' },
  { n: '34', label: 'PQRS', to: '/admin/pqrs' },
  { n: '35', label: 'Usuarios', to: '/admin/usuarios' },
  { n: '36', label: 'Estadísticas', to: '/admin/estadisticas' },
  { n: '37', label: 'Configuración', to: '/admin/configuracion' },
  { n: '+', label: 'Anuncios de portada', to: '/admin/anuncios', extra: true },
]

export default function IndicePantallas() {
  return (
    <div className="page">
      <section className="shell page-head">
        <p className="t-eyebrow" style={{ marginBottom: 14 }}>
          Referencia
        </p>
        <div className="cabecera">
          <h1 className="t-h1">Las 37 pantallas</h1>
          <p className="t-sub" style={{ lineHeight: 1.65, marginBottom: 10 }}>
            Correspondencia entre las vistas del diseño y las rutas de este frontend. Las marcadas
            como <strong>fiel</strong> se implementaron desde el archivo original; el resto se
            reconstruyó con el mismo sistema porque el archivo llega truncado.
          </p>
        </div>
      </section>

      <section className="shell" style={{ paddingTop: 48 }}>
        <div className="indice">
          {PANTALLAS.map((p) => (
            <Link key={p.to + p.n} to={p.to} className="indice__item">
              <span className="indice__n">{p.n}</span>
              <span>{p.label}</span>
              <span className="indice__nota">
                {p.extra
                  ? 'añadida'
                  : p.fiel
                    ? 'fiel'
                    : p.parcial
                      ? 'parcial'
                      : 'reconstruida'}
              </span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  )
}
