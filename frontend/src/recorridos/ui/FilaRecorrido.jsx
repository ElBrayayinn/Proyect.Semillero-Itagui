import { Link } from 'react-router-dom'
import ImageSlot from '@/compartido/ui/ImageSlot.jsx'
import '../estilos/tarjetas.css'

/** Recorrido en fila ancha: foto a la izquierda y ficha de datos a la derecha. */
export default function FilaRecorrido({ recorrido }) {
  return (
    <Link to={`/recorridos/${recorrido.slug}`} className="hc recFila">
      <div className="recFila__foto">
        <div className="hi" style={{ position: 'absolute', inset: 0 }}>
          <ImageSlot
            src={recorrido.imagen?.url}
            alt={recorrido.imagen?.alt}
            placeholder={`Foto: ${recorrido.nombre}`}
          />
        </div>
        <span className="pill recFila__pill">{recorrido.totalParadas} paradas</span>
      </div>
      <div className="recFila__cuerpo">
        <div>
          <p className="t-eyebrow" style={{ fontSize: 14, marginBottom: 10 }}>
            {recorrido.tipoTexto}
            {recorrido.accesible ? ' · Accesible' : ''}
          </p>
          <h3 className="t-h3" style={{ marginBottom: 12 }}>
            {recorrido.nombre}
          </h3>
          <p className="t-body" style={{ maxWidth: 560 }}>
            {recorrido.resumen}
          </p>
        </div>
        <div className="recFila__meta">
          <div className="datos">
            <span className="dato">
              <span className="dato__label">Distancia</span>
              <span className="dato__valor">{recorrido.distanciaTexto ?? '—'}</span>
            </span>
            <span className="dato">
              <span className="dato__label">Duración</span>
              <span className="dato__valor">{recorrido.duracionTexto ?? '—'}</span>
            </span>
            <span className="dato">
              <span className="dato__label">Dificultad</span>
              <span className="dato__valor">{recorrido.dificultadTexto}</span>
            </span>
          </div>
          <span className="btn btn--green">Ver recorrido</span>
        </div>
      </div>
    </Link>
  )
}
