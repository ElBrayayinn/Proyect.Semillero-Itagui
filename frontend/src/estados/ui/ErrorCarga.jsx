import { Link } from 'react-router-dom'
import Icon from '@/compartido/ui/Icon.jsx'
import '@/compartido/estilos/estado-pagina.css'
import '../estilos/esqueleto.css'

/**
 * Lo que se muestra cuando la consulta falló.
 *
 * El texto viene del backend, que escribe en español pensando en el ciudadano;
 * aquí solo se le pone un botón para reintentar. La única distinción que hace
 * la vista es entre «no existe» (404: reintentar no arregla nada, se ofrece
 * volver) y todo lo demás (la red o el servidor: reintentar es justo lo que
 * hay que hacer).
 *
 * `compacto` es para los fallos de una franja dentro de una página que sí
 * cargó: allí no puede haber otro `h1` ni una salida a la portada, porque la
 * página ya está delante de los ojos del visitante.
 */
export default function ErrorCarga({
  error,
  recargar,
  volverA = '/',
  textoVolver = 'Ir a la portada',
  compacto = false,
}) {
  const noExiste = error?.estado === 404
  const enMantenimiento = error?.estado === 503

  const titulo = noExiste
    ? 'Esto no está en el portal'
    : enMantenimiento
      ? 'El portal está en mantenimiento'
      : 'No pudimos cargar esta página'

  const detalle = error?.message ?? 'Algo salió mal al pedir la información.'

  if (compacto) {
    return (
      <div className="estado estado--compacto" role="alert">
        <p className="estado__textoCompacto">{detalle}</p>
        {!noExiste && recargar ? (
          <button type="button" className="btn btn--ghost btn--sm" onClick={recargar}>
            <Icon name="refresh" size={15} />
            Reintentar
          </button>
        ) : null}
      </div>
    )
  }

  return (
    <section className="shell estado" role="alert" aria-live="assertive">
      <span className="estado__icono estado__icono--azul">
        <Icon name={noExiste ? 'search' : 'refresh'} size={40} stroke={1.6} />
      </span>

      <h1 className="estado__titulo">{titulo}</h1>

      <p className="estado__texto">{detalle}</p>

      <div className="estado__acciones">
        {!noExiste && recargar && (
          <button type="button" className="btn btn--green btn--lg" onClick={recargar}>
            <Icon name="refresh" size={18} />
            Reintentar
          </button>
        )}
        <Link to={volverA} className="btn btn--ghost btn--lg">
          {textoVolver}
        </Link>
      </div>
    </section>
  )
}
