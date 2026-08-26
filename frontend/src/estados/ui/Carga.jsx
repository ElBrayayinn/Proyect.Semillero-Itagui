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
        <p className="t-eyebrow carga__eyebrow">
          Estado
        </p>
        <h1 className="t-h1 carga__titulo">
          Cargando contenido
        </h1>
      </section>

      <section className="shell carga" role="status" aria-live="polite" aria-busy="true">
        <span className="spin carga__spinner">
          <Icon name="refresh" size={40} stroke={1.6} />
        </span>
        <p className="t-sub">Buscando los sitios abiertos ahora…</p>
        <div className="carga__barra">
          <div className="carga__relleno bar" />
        </div>
      </section>

      <section className="shell carga__esqueletos" aria-hidden="true">
        <p className="t-kicker carga__kicker">
          Esqueleto del mosaico
        </p>
        <div className="esqueletos">
          <div className="sk esqueletos__item esqueletos__item--hero" />
          <div className="sk esqueletos__item esqueletos__item--wide" />
          <div className="sk esqueletos__item" />
          <div className="sk esqueletos__item" />
          <div className="sk esqueletos__item esqueletos__item--wide" />
        </div>
      </section>
    </div>
  )
}
