import { useState } from 'react'
import Icon from '@/compartido/ui/Icon.jsx'
import '../estilos/subnav.css'
import '../estilos/ficha-componente.css'

/** 19 Subnav — reconstruida. Barra secundaria para vistas con secciones. */

const SECCIONES = ['Resumen', 'Galería', 'Cómo llegar', 'Horarios', 'Sitios cercanos']

export default function FichaSubnav() {
  const [activo, setActivo] = useState(SECCIONES[0])

  return (
    <div className="page">
      <section className="shell" style={{ padding: '150px 0 160px' }}>
        <p className="t-kicker" style={{ marginBottom: 10 }}>
          Componente
        </p>
        <h1 className="specTitulo">Subnavegación</h1>
        <p className="t-sub" style={{ maxWidth: 620, marginBottom: 64 }}>
          Barra secundaria que aparece bajo el header en las fichas largas. Se ancla a 88px, cambia
          de sección al hacer scroll y conserva a la derecha la acción principal de la vista.
        </p>

        <div className="stack" style={{ gap: 56 }}>
          <div>
            <div className="specEtiqueta">
              <span className="specEtiqueta__nombre">Estado por defecto</span>
              <span className="t-small">pastilla activa sobre fondo #FAFAF8 · altura 44px</span>
            </div>
            <div className="subnav">
              <div className="subnav__enlaces">
                {SECCIONES.map((s) => (
                  <button
                    key={s}
                    type="button"
                    className={`subnav__enlace ${activo === s ? 'is-activo' : ''}`}
                    aria-pressed={activo === s}
                    onClick={() => setActivo(s)}
                  >
                    {s}
                  </button>
                ))}
              </div>
              <button type="button" className="btn btn--green btn--sm" style={{ height: 44 }}>
                Añadir a un recorrido
              </button>
            </div>
          </div>

          <div>
            <div className="specEtiqueta">
              <span className="specEtiqueta__nombre">Variante compacta</span>
              <span className="t-small">sin acción, para vistas de listado</span>
            </div>
            <div className="subnav" style={{ paddingRight: 26 }}>
              <div className="subnav__enlaces">
                {['Todos', 'Abiertos ahora', 'Gratis', 'Accesibles'].map((s, i) => (
                  <span key={s} className={`subnav__enlace ${i === 0 ? 'is-activo' : ''}`}>
                    {s}
                  </span>
                ))}
              </div>
              <span className="t-small row" style={{ gap: 6 }}>
                <Icon name="filter" size={16} stroke={1.7} />
                124 resultados
              </span>
            </div>
          </div>

          <div className="grid grid--3" style={{ gap: 20 }}>
            <div className="stat" style={{ padding: '24px 26px' }}>
              <p className="t-eyebrow" style={{ fontSize: 14, marginBottom: 6 }}>
                Anclaje
              </p>
              <p className="t-small">
                Sticky a 88px, justo bajo el header. Sombra suave solo cuando queda pegada.
              </p>
            </div>
            <div className="stat" style={{ padding: '24px 26px' }}>
              <p className="t-eyebrow" style={{ fontSize: 14, marginBottom: 6 }}>
                Estados
              </p>
              <p className="t-small">
                Activo con fondo #FAFAF8 y peso 600; el resto en #6B7783 y peso 500.
              </p>
            </div>
            <div className="stat" style={{ padding: '24px 26px' }}>
              <p className="t-eyebrow" style={{ fontSize: 14, marginBottom: 6 }}>
                Acción
              </p>
              <p className="t-small">
                Como máximo una, siempre a la derecha y en pastilla verde de 44px.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
