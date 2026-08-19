import Icon from './Icon.jsx'
import '../estilos/plano.css'

/**
 * Plano esquemático del diseño: vías blancas rotadas, manzanas verdes y pines
 * dibujados con divs. No es un mapa real — sustituible por Leaflet o MapLibre
 * conservando este marco y sus controles.
 */
export default function Plano({
  alto = 420,
  vias = VIAS_FICHA,
  manzanas = MANZANAS_FICHA,
  children,
}) {
  return (
    <div className="plano" style={{ height: alto }}>
      <div className="plano__tinte" />
      {vias.map((v, i) => (
        <div key={`v${i}`} className="plano__via" style={v} />
      ))}
      {manzanas.map((m, i) => (
        <div key={`m${i}`} className="plano__manzana" style={m} />
      ))}
      {children}
    </div>
  )
}

/** Trazado de la ficha de sitio (vista 03). */
export const VIAS_FICHA = [
  { left: '-10%', top: '22%', width: '120%', height: 14, transform: 'rotate(-4deg)' },
  { left: '-10%', top: '62%', width: '120%', height: 10, transform: 'rotate(3deg)' },
  { left: '28%', top: '-10%', width: 12, height: '120%', transform: 'rotate(6deg)' },
  { left: '68%', top: '-10%', width: 8, height: '120%', transform: 'rotate(-5deg)' },
]

export const MANZANAS_FICHA = [
  { left: '38%', top: '30%', width: '26%', height: '34%', background: '#DCE4DA' },
  { left: '10%', top: '52%', width: '14%', height: '22%', background: '#E4E5E0', borderRadius: 16 },
  { left: '74%', top: '20%', width: '16%', height: '26%', background: '#E4E5E0', borderRadius: 16 },
]

/** Trazado del mapa municipal a pantalla completa (vista 04). */
export const VIAS_MAPA = [
  { left: '-6%', top: '18%', width: '112%', height: 16, transform: 'rotate(-5deg)' },
  { left: '-6%', top: '47%', width: '112%', height: 22, transform: 'rotate(-3deg)' },
  { left: '-6%', top: '76%', width: '112%', height: 12, transform: 'rotate(2deg)' },
  { left: '22%', top: '-6%', width: 14, height: '112%', transform: 'rotate(7deg)' },
  { left: '56%', top: '-6%', width: 10, height: '112%', transform: 'rotate(-6deg)' },
  { left: '80%', top: '-6%', width: 8, height: '112%', transform: 'rotate(4deg)' },
]

export const MANZANAS_MAPA = [
  { left: '30%', top: '52%', width: '22%', height: '26%', background: '#DCE4DA', borderRadius: 22 },
  { left: '62%', top: '24%', width: '16%', height: '20%', background: '#E4E5E0', borderRadius: 18 },
  { left: '8%', top: '30%', width: '12%', height: '16%', background: '#E4E5E0', borderRadius: 16 },
  { left: '66%', top: '66%', width: '20%', height: '22%', background: '#DCE4DA', borderRadius: 20 },
]

export function ControlesZoom({ conUbicacion = false }) {
  return (
    <div className="plano__zoom">
      <button type="button" className="plano__btn" aria-label="Acercar">
        +
      </button>
      <button type="button" className="plano__btn" aria-label="Alejar">
        −
      </button>
      {conUbicacion ? (
        <button
          type="button"
          className="plano__btn"
          aria-label="Mi ubicación"
          style={{ color: 'var(--blue)' }}
        >
          <Icon name="navigation" size={20} />
        </button>
      ) : null}
    </div>
  )
}
