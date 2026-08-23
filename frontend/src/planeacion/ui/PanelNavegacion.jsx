import Icon from '@/compartido/ui/Icon.jsx'
import Mapa, { MarcadorUsuario, MarcadorDestino, TrazadoRuta, EncuadrarPuntos } from '@/compartido/ui/Mapa.jsx'
import { Barra, Girador } from '@/estados/ui/Esqueleto.jsx'
import useNavegacion, { ESTADOS } from '../datos/NavegacionContexto.jsx'
import '../estilos/navegacion-viva.css'

/**
 * Panel de navegación en vivo, anclado abajo.
 *
 * Se monta en el marco público, no en una vista: así el visitante puede entrar
 * a la ficha de la siguiente parada, mirar la agenda o volver al mapa sin
 * perder el trayecto que lleva andado.
 */
export default function PanelNavegacion() {
  const { estado, activa, destino, ruta, posicion, progreso, ofreceRecalcular, error, recalcular, terminar } =
    useNavegacion()

  if (!activa) return null

  return (
    <aside className="navViva" role="region" aria-label="Navegación en curso">
      <div className="navViva__caja">
        {estado === ESTADOS.LLEGADA ? (
          <Llegada destino={destino} alCerrar={terminar} />
        ) : (
          <>
            {/* Antes esto era solo texto: "faltan 850 m" sin nada que lo
                muestre. El trazado (o la línea aproximada) y el punto del
                visitante ahora se ven, no solo se calculan. */}
            {ruta?.geometria?.length && posicion ? (
              <Mapa alto={170} centro={posicion} zoom={16} className="navViva__mapa">
                <EncuadrarPuntos puntos={[posicion, destino?.ubicacion].filter(Boolean)} />
                <TrazadoRuta geometria={ruta.geometria} aproximada={ruta.rutaAproximada} />
                <MarcadorUsuario posicion={posicion} />
                <MarcadorDestino punto={destino?.ubicacion} />
              </Mapa>
            ) : null}

            <div className="navViva__cabecera">
              <span className="navViva__icono">
                <Icon name="navigation" size={20} stroke={1.8} />
              </span>
              <div className="navViva__texto">
                <p className="navViva__destino">{destino?.nombre}</p>
                <p className="t-small">
                  {estado === ESTADOS.CALCULANDO || estado === ESTADOS.PIDIENDO_PERMISO ? (
                    <>
                      <Girador tamano={13} />{' '}
                      {estado === ESTADOS.PIDIENDO_PERMISO ? 'Leyendo tu ubicación…' : 'Trazando la ruta…'}
                    </>
                  ) : progreso ? (
                    <>
                      Faltan {formatearMetros(progreso.restanteMetros)}
                      {progreso.etaMinutos ? ` · ${progreso.etaMinutos} min` : ''}
                    </>
                  ) : (
                    ruta?.duracionTexto
                  )}
                </p>
              </div>
              <button
                type="button"
                className="navViva__cerrar"
                onClick={terminar}
                aria-label="Terminar la navegación"
              >
                <Icon name="close" size={18} stroke={2} />
              </button>
            </div>

            {progreso ? <Barra porcentaje={progreso.porcentaje} etiqueta="Avance del trayecto" /> : null}

            {/* Cuando ArcGIS no responde, el trazado es una línea recta: hay
                que decirlo, no dar por buena una ruta que no existe. */}
            {ruta?.rutaAproximada && ruta?.aviso ? (
              <p className="navViva__aviso">
                <Icon name="info" size={15} stroke={1.8} />
                {ruta.aviso}
              </p>
            ) : null}

            {error ? (
              <p className="navViva__aviso navViva__aviso--alerta">
                <Icon name="alert" size={15} stroke={1.8} />
                {error}
              </p>
            ) : null}

            {ofreceRecalcular ? (
              <div className="navViva__desvio">
                <p className="t-small">Te saliste de la ruta.</p>
                <button type="button" className="btn btn--green btn--sm" onClick={recalcular}>
                  Recalcular
                </button>
              </div>
            ) : null}
          </>
        )}
      </div>
    </aside>
  )
}

function Llegada({ destino, alCerrar }) {
  return (
    <div className="navViva__llegada">
      <span className="navViva__icono navViva__icono--verde">
        <Icon name="checkCircle" size={22} stroke={1.8} />
      </span>
      <div className="navViva__texto">
        <p className="navViva__destino">Llegaste a {destino?.nombre}</p>
        <p className="t-small">Que disfrutes la visita.</p>
      </div>
      <button type="button" className="btn btn--ghost btn--sm" onClick={alCerrar}>
        Cerrar
      </button>
    </div>
  )
}

/** Bajo el kilómetro se cuenta en metros: «850 m» dice más que «0,9 km». */
function formatearMetros(metros) {
  if (metros < 1000) return `${Math.round(metros / 10) * 10} m`
  return `${(metros / 1000).toFixed(1).replace('.', ',')} km`
}
