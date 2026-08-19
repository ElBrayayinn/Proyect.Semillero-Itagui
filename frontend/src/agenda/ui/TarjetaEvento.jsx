import { Link } from 'react-router-dom'
import ImageSlot from '@/compartido/ui/ImageSlot.jsx'
import '@/compartido/estilos/tarjeta-foto.css'

/** «6 ago» para la pastilla: la fecha larga no cabe y no hace falta. */
function fechaCorta(iso) {
  if (!iso) return null
  const [anio, mes, dia] = iso.split('-').map(Number)
  const fecha = new Date(anio, mes - 1, dia)
  return fecha
    .toLocaleDateString('es-CO', { day: 'numeric', month: 'short' })
    .replace('.', '')
}

/** Tarjeta de evento de la agenda: foto, pastilla de fecha, nombre y lugar. */
export default function TarjetaEvento({ evento }) {
  return (
    <Link to={`/agenda/${evento.slug}`} className="hc tarjetaFoto">
      <div className="tarjetaFoto__foto">
        <div className="hi" style={{ position: 'absolute', inset: 0 }}>
          <ImageSlot
            src={evento.imagen?.url}
            alt={evento.imagen?.alt}
            placeholder={`Foto: ${evento.titulo}`}
          />
        </div>
        <span className="pill pill--lg tarjetaFoto__marca">{fechaCorta(evento.fechaISO)}</span>
        {/* Un evento cancelado sigue en la agenda a propósito: quien lo tenía
            en el calendario necesita enterarse justo aquí. */}
        {evento.cancelado ? <span className="tarjetaFoto__cancelado">Cancelado</span> : null}
      </div>
      <div className="tarjetaFoto__cuerpo">
        <h3 className="tarjetaFoto__titulo">{evento.titulo}</h3>
        <p className="t-small">
          {evento.lugar?.nombre ?? 'Itagüí'}
          {evento.horaTexto ? ` · ${evento.horaTexto}` : ''}
        </p>
      </div>
    </Link>
  )
}
