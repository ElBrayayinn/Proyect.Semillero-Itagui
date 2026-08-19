import { Link } from 'react-router-dom'
import Icon from '@/compartido/ui/Icon.jsx'
import '@/busqueda/estilos/buscar.css'
import '@/navegacion/estilos/mapa-del-sitio.css'
import '../estilos/ficha-componente.css'
import '@/compartido/estilos/desplegables.css'

/** 18 Buscador — reconstruida. Superposición que abre el icono del header. */

const SUGERENCIAS = [
  { icon: 'pin', titulo: 'Parque Ditaires', nota: 'Parques · Comuna 4', to: '/sitios/parque-ditaires' },
  {
    icon: 'route',
    titulo: 'Itagüí de puertas abiertas',
    nota: 'Recorrido cultural · 3 h 30',
    to: '/recorridos/itagui-de-puertas-abiertas',
  },
  {
    icon: 'calendar',
    titulo: 'Festival de las Flores',
    nota: 'Sábado 30 de agosto',
    to: '/agenda/festival-de-las-flores',
  },
  { icon: 'bed', titulo: 'Dónde dormir y comer', nota: 'Hoteles y restaurantes con RNT', to: '/dormir-y-comer' },
]

const RECIENTES = ['mercado campesino', 'calle 50', 'alto de manzanillo']

export default function FichaBuscador() {
  return (
    <div className="page">
      <section className="shell" style={{ padding: '150px 0 160px' }}>
        <p className="t-kicker" style={{ marginBottom: 10 }}>
          Componente
        </p>
        <h1 className="specTitulo">Buscador</h1>
        <p className="t-sub" style={{ maxWidth: 620, marginBottom: 64 }}>
          Superposición que abre el icono de lupa del header. Muestra sugerencias antes de escribir
          y resultados en vivo al teclear; al pulsar Intro lleva a la vista de búsqueda completa.
        </p>

        <div className="specEtiqueta">
          <span className="specEtiqueta__nombre">Estado inicial</span>
          <span className="t-small">campo de 68px · panel con sombra 0 20px 48px</span>
        </div>

        <div className="specFondo">
          <div className="buscarBarra" style={{ marginTop: 0 }}>
            <Icon name="search" size={22} style={{ color: 'var(--muted)', flex: '0 0 auto' }} />
            <input type="search" placeholder="Sitios, eventos, recorridos…" aria-label="Buscar" />
            <span className="pill pill--quiet">Esc</span>
          </div>

          <div className="ddp__panel" style={{ marginTop: 14, padding: 14 }}>
            <p className="mapaSitio__grupo" style={{ padding: '6px 14px' }}>
              Sugerencias
            </p>
            {SUGERENCIAS.map((s) => (
              <Link key={s.to} to={s.to} className="ddl ddl--inline">
                <span className="row" style={{ gap: 12 }}>
                  <span className="utilIcono" style={{ width: 36, height: 36, borderRadius: 11 }}>
                    <Icon name={s.icon} size={17} stroke={1.6} />
                  </span>
                  <span className="stack">
                    <span className="ddl__titulo">{s.titulo}</span>
                    <span className="ddl__nota">{s.nota}</span>
                  </span>
                </span>
                <Icon name="arrowUpRight" size={16} stroke={1.8} style={{ color: 'var(--muted)' }} />
              </Link>
            ))}

            <span className="ddp__sep" />
            <p className="mapaSitio__grupo" style={{ padding: '6px 14px' }}>
              Búsquedas recientes
            </p>
            <div className="chips" style={{ padding: '0 14px 8px' }}>
              {RECIENTES.map((r) => (
                <Link key={r} to="/buscar" className="chip">
                  {r}
                </Link>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid--3" style={{ gap: 20, marginTop: 56 }}>
          <div className="stat" style={{ padding: '24px 26px' }}>
            <p className="t-eyebrow" style={{ fontSize: 14, marginBottom: 6 }}>
              Apertura
            </p>
            <p className="t-small">
              Desde el icono del header o con la tecla «/». Cierra con Esc o clic fuera.
            </p>
          </div>
          <div className="stat" style={{ padding: '24px 26px' }}>
            <p className="t-eyebrow" style={{ fontSize: 14, marginBottom: 6 }}>
              Alcance
            </p>
            <p className="t-small">
              Sitios, recorridos, eventos y fotografías. Sin tildes ni mayúsculas obligatorias.
            </p>
          </div>
          <div className="stat" style={{ padding: '24px 26px' }}>
            <p className="t-eyebrow" style={{ fontSize: 14, marginBottom: 6 }}>
              Teclado
            </p>
            <p className="t-small">
              Flechas para recorrer resultados, Intro para abrir el seleccionado.
            </p>
          </div>
        </div>
      </section>
    </div>
  )
}
