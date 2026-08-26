import { Link, useNavigate } from 'react-router-dom'
import ImageSlot from '@/compartido/ui/ImageSlot.jsx'
import Icon from '@/compartido/ui/Icon.jsx'
import { nombrePlano } from '../datos/sitios.js'
import '../estilos/mosaico.css'

/** Traduce el tamaño de mosaico a la variante tipográfica del diseño. */
function varianteDe(span = {}) {
  if (span.col === 2 && span.row === 2) return 'tile--grande'
  if (span.row === 2) return 'tile--alta'
  if (span.col === 2) return 'tile--media'
  return ''
}

/**
 * Celda del mosaico de sitios: fotografía a sangre, velo inferior, pastilla de
 * categoría y título. El tamaño lo decide `span` (columnas × filas).
 *
 * Muestra exactamente lo que el diseño le asigna a la tarjeta —imagen, nombre,
 * categoría, comuna, calificación y apertura— y nada más. La descripción, los
 * horarios y la galería llegan cuando el visitante entra a la ficha.
 */
export default function TileSitio({ sitio, etiqueta, titulo, conIr = false, span }) {
  const s = span || {}
  const variante = varianteDe(s)
  const nombre = nombrePlano(sitio)
  const abierto = sitio.apertura?.abiertoAhora
  const navigate = useNavigate()

  /** Salta al mapa sin arrastrar el clic hasta el enlace de la ficha (la
   * tarjeta entera es un `<Link>`): sin esto el navegador seguiría los dos
   * destinos a la vez. */
  const irAlMapa = (e) => {
    e.preventDefault()
    e.stopPropagation()
    navigate(`/mapa?sitio=${encodeURIComponent(sitio.slug)}`)
  }

  return (
    <Link
      to={`/sitios/${sitio.slug}`}
      className={`hc tile ${variante}`}
      style={{
        gridColumn: s.col > 1 ? `span ${s.col}` : undefined,
        gridRow: s.row > 1 ? `span ${s.row}` : undefined,
      }}
    >
      <div className="hi tile__foto">
        {/* El texto alternativo lo escribe quien sube la foto en el panel: es
            un requisito de accesibilidad de la ficha, no un adorno. */}
        <ImageSlot src={sitio.imagen?.url} alt={sitio.imagen?.alt} placeholder={`Foto: ${nombre}`} />
      </div>
      <button
        type="button"
        className="tile__mapa"
        aria-label={`Ver ${nombre} en el mapa`}
        title="Ver en el mapa"
        onClick={irAlMapa}
      >
        <Icon name="map" size={17} stroke={1.8} />
      </button>
      <div className="tile__velo" />
      <div className="tile__pie">
        <div>
          <span
            className="pill tile__pill"
            style={sitio.categoria?.color ? { background: sitio.categoria.color, color: '#fff' } : undefined}
          >
            {etiqueta ?? sitio.categoria?.nombre}
          </span>
          <p className="tile__nombre">{titulo ?? sitio.nombre}</p>
          <p className="tile__meta">
            {sitio.comuna}
            {sitio.totalResenas > 0 ? (
              <>
                <span aria-hidden="true"> · </span>
                <Icon name="star" size={13} filled style={{ color: 'var(--yellow)' }} />
                {String(sitio.calificacion).replace('.', ',')}
              </>
            ) : null}
            {/* La bandera `mostrarAbiertoAhora` puede estar apagada: entonces
                `apertura` llega en null y la píldora no se pinta. */}
            {sitio.apertura ? (
              <>
                <span aria-hidden="true"> · </span>
                <span className={abierto ? 'tile__abierto' : 'tile__cerrado'}>
                  {abierto ? 'Abierto' : 'Cerrado'}
                </span>
              </>
            ) : null}
          </p>
        </div>
        {conIr ? (
          <span className="ha tile__ir">
            <Icon name="arrowUpRight" size={17} stroke={1.8} />
          </span>
        ) : null}
      </div>
    </Link>
  )
}
