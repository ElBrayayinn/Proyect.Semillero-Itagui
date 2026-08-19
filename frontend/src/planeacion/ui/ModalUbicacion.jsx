import { useEffect, useRef } from 'react'
import Icon from '@/compartido/ui/Icon.jsx'
import { MODOS } from '../datos/planeacion.js'
import '../estilos/navegacion-viva.css'

/**
 * Modal previo a pedir la ubicación.
 *
 * El diseño lo exige y con razón: el navegador solo deja preguntar una vez de
 * forma útil, y un «denegar» por sorpresa deja al visitante sin navegación
 * hasta que entre a la configuración del navegador. Aquí se explica antes para
 * qué se pide, y se ofrece la salida —marcar el punto de partida en el mapa—
 * sin haber gastado la única pregunta.
 */
export default function ModalUbicacion({ sitio, modo, alCambiarModo, alAceptar, alElegirEnMapa, alCerrar }) {
  const caja = useRef(null)

  useEffect(() => {
    /// El foco entra al modal: quien navega con teclado no debe quedarse detrás.
    caja.current?.querySelector('button')?.focus()

    const alTeclear = (e) => {
      if (e.key === 'Escape') alCerrar()
    }
    document.addEventListener('keydown', alTeclear)
    return () => document.removeEventListener('keydown', alTeclear)
  }, [alCerrar])

  return (
    <div className="modalUbi" role="dialog" aria-modal="true" aria-labelledby="modalUbi-titulo">
      <div className="modalUbi__velo" onClick={alCerrar} aria-hidden="true" />
      <div className="modalUbi__caja" ref={caja}>
        <span className="modalUbi__icono">
          <Icon name="navigation" size={26} stroke={1.7} />
        </span>

        <h2 className="modalUbi__titulo" id="modalUbi-titulo">
          ¿Te llevamos hasta {sitio?.nombre}?
        </h2>
        <p className="t-small modalUbi__texto">
          Para trazar la ruta y avisarte cuando llegues necesitamos leer tu ubicación mientras dure
          el trayecto. No se guarda ni se comparte con nadie.
        </p>

        <fieldset className="modalUbi__modos">
          <legend className="t-kicker">Cómo vas</legend>
          {MODOS.map((m) => (
            <button
              key={m.id}
              type="button"
              className={`chip ${modo === m.id ? 'is-activo' : ''}`}
              aria-pressed={modo === m.id}
              onClick={() => alCambiarModo(m.id)}
            >
              <Icon name={m.icono} size={16} stroke={1.7} />
              {m.texto}
            </button>
          ))}
        </fieldset>

        <div className="modalUbi__acciones">
          <button type="button" className="btn btn--green btn--lg" onClick={alAceptar}>
            Usar mi ubicación
          </button>
          <button type="button" className="btn btn--ghost btn--lg" onClick={alElegirEnMapa}>
            Elegir punto en el mapa
          </button>
        </div>

        <button type="button" className="modalUbi__cerrar" onClick={alCerrar} aria-label="Cerrar">
          <Icon name="close" size={18} stroke={2} />
        </button>
      </div>
    </div>
  )
}
