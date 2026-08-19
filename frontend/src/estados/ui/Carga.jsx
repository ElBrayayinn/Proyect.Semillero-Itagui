import Icon from '@/compartido/ui/Icon.jsx'
import '../estilos/carga.css'

/**
 * 20 Carga — reconstruida. Reúne los tres cargadores que el diseño define en
 * su hoja de estilos: `.spin`, `.bar` y `.sk` (esqueleto pulsante).
 */
export default function Carga() {
  return (
    <div className="page">
      <section className="shell page-head">
        <p className="t-eyebrow" style={{ marginBottom: 14 }}>
          Estado
        </p>
        <h1 className="t-h1" style={{ maxWidth: '16ch' }}>
          Cargando contenido
        </h1>
      </section>

      <section className="shell carga">
        <span className="spin" style={{ color: 'var(--blue)', display: 'inline-flex' }}>
          <Icon name="refresh" size={40} stroke={1.6} />
        </span>
        <p className="t-sub">Buscando los sitios abiertos ahora…</p>
        <div className="carga__barra">
          <div className="carga__relleno bar" />
        </div>
      </section>

      <section className="shell" style={{ paddingBottom: 40 }}>
        <p className="t-kicker" style={{ marginBottom: 8 }}>
          Esqueleto del mosaico
        </p>
        <div className="esqueletos">
          <div className="sk" style={{ gridColumn: 'span 2', gridRow: 'span 2', borderRadius: 24 }} />
          <div className="sk" style={{ gridColumn: 'span 2', borderRadius: 24 }} />
          <div className="sk" style={{ borderRadius: 24 }} />
          <div className="sk" style={{ borderRadius: 24 }} />
          <div className="sk" style={{ gridColumn: 'span 2', borderRadius: 24 }} />
        </div>
      </section>
    </div>
  )
}
