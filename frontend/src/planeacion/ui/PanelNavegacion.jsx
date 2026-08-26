import { useState } from 'react'
import { createPortal } from 'react-dom'
import Icon from '@/compartido/ui/Icon.jsx'
import MapaNavegacionVivo from './MapaNavegacionVivo.jsx'
import { Barra, Girador } from '@/estados/ui/Esqueleto.jsx'
import useNavegacion, { ESTADOS, MENSAJE_SENAL_PERDIDA } from '../datos/NavegacionContexto.jsx'
import '../estilos/navegacion-viva.css'

/**
 * Panel de navegación en vivo, anclado abajo.
 *
 * Se monta en el marco público, no en una vista: así el visitante puede entrar
 * a la ficha de la siguiente parada, mirar la agenda o volver al mapa sin
 * perder el trayecto que lleva andado.
 */
export default function PanelNavegacion() {
  const {
    estado,
    activa,
    destino,
    ruta,
    posicion,
    progreso,
    instruccion,
    ofreceRecalcular,
    vozActiva,
    setVozActiva,
    error,
    senalPerdida,
    terminar,
  } = useNavegacion()
  const [expandido, setExpandido] = useState(false)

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
              expandido ? (
                // Portal a document.body: `.navViva` tiene `transform`, que
                // vuelve a la tarjeta el «containing block» de cualquier hijo
                // `position: fixed» — sin el portal, esto no cubriría la
                // pantalla real, solo el recuadro flotante de la tarjeta.
                createPortal(
                  <div
                    className="navViva__mapaFull"
                    role="dialog"
                    aria-modal="true"
                    aria-label={`Mapa de la ruta a ${destino?.nombre ?? 'el destino'}`}
                  >
                    <MapaNavegacionVivo alto="100%" className="navViva__mapaFull__mapa">
                      <button
                        type="button"
                        className="plano__btn navViva__mapaFull__cerrar"
                        aria-label="Cerrar el mapa a pantalla completa"
                        onClick={() => setExpandido(false)}
                      >
                        <Icon name="close" size={20} stroke={2} />
                      </button>
                    </MapaNavegacionVivo>
                  </div>,
                  document.body,
                )
              ) : (
                <MapaNavegacionVivo alto={170} className="navViva__mapa">
                  {/* Arriba a la derecha porque la atribución de las teselas
                      (obligatoria por licencia) ya ocupa la esquina inferior. */}
                  <button
                    type="button"
                    className="plano__btn navViva__expandir"
                    aria-label="Ampliar el mapa a pantalla completa"
                    onClick={() => setExpandido(true)}
                  >
                    <Icon name="arrowUpRight" size={20} stroke={2} />
                  </button>
                </MapaNavegacionVivo>
              )
            ) : null}

            <div className="navViva__cabecera">
              <span className="navViva__icono">
                <Icon name="navigation" size={20} stroke={1.8} />
              </span>
              <div className="navViva__texto">
                {/* Con maniobra activa, esa es la línea que importa mientras se
                    camina — el nombre del destino pasa a ser el dato de apoyo,
                    no al revés. */}
                {instruccion && estado === ESTADOS.EN_MARCHA ? (
                  <>
                    <p className="navViva__destino">{instruccion.texto}</p>
                    <p className="t-small">
                      {formatearMetros(instruccion.distanciaM)}
                      {progreso?.etaMinutos ? ` · llegas en ${progreso.etaMinutos} min` : ''}
                    </p>
                  </>
                ) : (
                  <>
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
                  </>
                )}
              </div>
              <button
                type="button"
                className="navViva__silencio"
                onClick={() => setVozActiva(!vozActiva)}
                aria-label={vozActiva ? 'Silenciar las indicaciones de voz' : 'Activar las indicaciones de voz'}
                aria-pressed={!vozActiva}
              >
                <Icon name={vozActiva ? 'volume' : 'volumeMute'} size={18} stroke={1.8} />
              </button>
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

            {/* Distinto del banner de `error` de arriba: esto es señal perdida
                CON LA NAVEGACIÓN YA EN MARCHA, no un fallo al pedir permiso.
                Solo tiene sentido mientras se está navegando -- en otros
                estados (calculando, llegada) no hay nada que "perder". */}
            {senalPerdida && estado === ESTADOS.EN_MARCHA ? (
              <p className="navViva__aviso navViva__aviso--alerta">
                <Icon name="alert" size={15} stroke={1.8} />
                {MENSAJE_SENAL_PERDIDA}
              </p>
            ) : null}

            {/* El recálculo ya no espera un toque: se dispara solo a los 15 s
                de desvío sostenido (ver NavegacionContexto.jsx). Esto solo
                informa que está en curso, no vuelve a pedir confirmación. */}
            {ofreceRecalcular ? (
              <p className="navViva__aviso">
                <Girador tamano={14} /> Te saliste de la ruta, recalculando…
              </p>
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
