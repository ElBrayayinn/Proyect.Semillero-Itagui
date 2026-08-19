import { Link } from 'react-router-dom'
import ImageSlot from '@/compartido/ui/ImageSlot.jsx'
import '../estilos/tarjetas.css'

/** Recorrido en columna: la usa el listado y los bloques de tres columnas. */
export default function TarjetaRecorrido({ recorrido }) {
  return (
    <Link to={`/recorridos/${recorrido.slug}`} className="hc recCard">
      <div className="recCard__foto">
        <div className="hi" style={{ position: 'absolute', inset: 0 }}>
          <ImageSlot
            src={recorrido.imagen?.url}
            alt={recorrido.imagen?.alt}
            placeholder={`Foto: ${recorrido.nombre}`}
          />
        </div>
        <span className="pill recFila__pill">{recorrido.totalParadas} paradas</span>
      </div>
      <div className="recCard__cuerpo">
        <p className="t-eyebrow" style={{ fontSize: 13, marginBottom: 8 }}>
          {recorrido.tipoTexto}
        </p>
        <h3 className="recCard__titulo">{recorrido.nombre}</h3>
        <p className="t-small" style={{ marginBottom: 20, lineHeight: 1.6, fontSize: 16 }}>
          {recorrido.resumen}
        </p>
        <div className="recCard__pies">
          <span>{recorrido.distanciaTexto ?? '—'}</span>
          <span>{recorrido.duracionTexto ?? '—'}</span>
          <span>{recorrido.dificultadTexto}</span>
        </div>
      </div>
    </Link>
  )
}
