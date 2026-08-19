import { useCallback, useState } from 'react'
import { Link, useParams } from 'react-router-dom'

import Icon from '@/compartido/ui/Icon.jsx'
import Casilla from '@/compartido/ui/Casilla.jsx'
import api from '@/compartido/datos/api.js'
import useConsulta from '@/compartido/datos/useConsulta.js'
import useAccion from '@/compartido/datos/useAccion.js'
import { Bloque, Girador } from '@/estados/ui/Esqueleto.jsx'
import ErrorCarga from '@/estados/ui/ErrorCarga.jsx'
import useSesion from '../datos/SesionContexto.jsx'
import {
  detallePqrs,
  plantillasPqrs,
  responderPqrs,
  trasladarPqrs,
  tonoDePqrs,
} from '../datos/panel.js'
import '../estilos/panel.css'

/** Estados en los que todavía cabe responder o trasladar. */
const ABIERTOS = ['RECIBIDA', 'ASIGNADA', 'TRASLADADA']

/**
 * 34b Detalle de una PQRS.
 *
 * Responder cierra el radicado salvo que se diga lo contrario, y el texto que
 * se escribe aquí es el que recibe el ciudadano: no hay una versión interna y
 * otra externa. Las plantillas son un punto de partida editable, no una
 * respuesta automática.
 */
export default function DetallePqrs() {
  const { id } = useParams()
  const { puede } = useSesion()

  const consulta = useConsulta(
    useCallback((senal) => detallePqrs(id, senal), [id]),
    [id],
  )

  const p = consulta.datos

  const plantillas = useConsulta(
    useCallback((senal) => plantillasPqrs(p?.tipo, senal), [p?.tipo]),
    [p?.tipo],
    { activo: Boolean(p?.tipo) },
  )

  const [respuesta, setRespuesta] = useState('')
  const [cerrar, setCerrar] = useState(true)
  const [dependencia, setDependencia] = useState('')
  const [notaTraslado, setNotaTraslado] = useState('')
  const [trasladando, setTrasladando] = useState(false)

  const envio = useAccion(responderPqrs)
  const traslado = useAccion(trasladarPqrs)

  const puedeResponder = puede('pqrs.responder')

  if (consulta.error) {
    return (
      <div className="pnl">
        <ErrorCarga
          error={consulta.error}
          recargar={consulta.recargar}
          volverA="/admin/pqrs"
          textoVolver="Volver a PQRS"
        />
      </div>
    )
  }

  if (consulta.cargando || !p) {
    return (
      <div className="pnl" aria-busy="true">
        <Bloque alto={560} radio={18} />
      </div>
    )
  }

  const abierta = ABIERTOS.includes(p.estado)
  const error = envio.error ?? traslado.error

  const responder = async () => {
    if (await envio.ejecutar(p.id, respuesta, cerrar)) {
      setRespuesta('')
      consulta.recargar()
    }
  }

  const trasladar = async () => {
    if (await traslado.ejecutar(p.id, dependencia, notaTraslado || undefined)) {
      setDependencia('')
      setNotaTraslado('')
      setTrasladando(false)
      consulta.recargar()
    }
  }

  return (
    <div className="pnl">
      <div className="pnl__head">
        <div>
          <Link to="/admin/pqrs" className="link-more" style={{ paddingBottom: 8 }}>
            <Icon name="chevronLeft" size={16} stroke={2} /> Volver a PQRS
          </Link>
          <h1 className="pnl__titulo">{p.asunto}</h1>
          <p className="pnl__bajada">
            {p.radicado} · {p.tipoTexto}
            {p.subtipo ? ` (${p.subtipo.toLowerCase().replace(/_/g, ' ')})` : ''} · radicada el{' '}
            {fecha(p.fechaRadicacion)}
          </p>
        </div>
        <div className="pnl__acciones">
          <span className={`badge badge--${tonoDePqrs(p.estado)}`}>{p.estadoTexto}</span>
          {p.plazo ? (
            <span
              className={`badge badge--${p.plazo.vencido || p.plazo.venceHoy ? 'rojo' : 'amarillo'}`}
            >
              {p.plazo.etiqueta}
            </span>
          ) : null}
        </div>
      </div>

      {error ? (
        <p className="pnl__aviso" role="alert">
          <Icon name="alert" size={17} stroke={1.7} />
          {error.message}
        </p>
      ) : null}

      <div className="editor">
        <div className="stack" style={{ gap: 24 }}>
          <div className="panel">
            <div className="panel__head">
              <h2 className="panel__titulo">Lo que radicó el ciudadano</h2>
            </div>
            <div className="panel__cuerpo">
              <p className="t-body" style={{ color: 'var(--ink)', marginBottom: 24, whiteSpace: 'pre-wrap' }}>
                {p.descripcion}
              </p>
              <div className="grid grid--2" style={{ gap: 20 }}>
                <Dato label="Nombre" valor={p.ciudadano} />
                <Dato label="Documento" valor={p.documento} />
                <Dato label="Correo" valor={p.correo} />
                <Dato label="Teléfono" valor={p.telefono} />
                {p.sitioRelacionado ? (
                  <Dato label="Sitio relacionado" valor={p.sitioRelacionado.nombre} />
                ) : null}
                {p.dependenciaTraslado ? (
                  <Dato label="Trasladada a" valor={p.dependenciaTraslado} />
                ) : null}
              </div>
            </div>
          </div>

          {p.adjuntos?.length ? (
            <div className="panel">
              <div className="panel__head">
                <h2 className="panel__titulo">Adjuntos</h2>
              </div>
              <div className="panel__cuerpo">
                <div className="ranking">
                  {p.adjuntos.map((a) => (
                    <div
                      className="ranking__fila"
                      key={a.id}
                      style={{ gridTemplateColumns: 'auto 1fr auto' }}
                    >
                      <Icon name="file" size={18} stroke={1.6} style={{ color: 'var(--blue)' }} />
                      <span className="tabla__principal">{a.nombreArchivo}</span>
                      <a
                        href={api.archivo(a.url)}
                        target="_blank"
                        rel="noreferrer"
                        className="iconoBtn"
                        aria-label={`Abrir ${a.nombreArchivo}`}
                      >
                        <Icon name="download" size={16} stroke={1.7} />
                      </a>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : null}

          {p.respuesta ? (
            <div className="panel">
              <div className="panel__head">
                <h2 className="panel__titulo">Respuesta enviada</h2>
                <span className="t-small">
                  {fecha(p.fechaRespuesta)}
                  {p.respondidoPor ? ` · ${p.respondidoPor.nombreCompleto}` : ''}
                </span>
              </div>
              <div className="panel__cuerpo">
                <p className="t-body" style={{ color: 'var(--ink)', whiteSpace: 'pre-wrap' }}>
                  {p.respuesta}
                </p>
              </div>
            </div>
          ) : null}

          {abierta && puedeResponder ? (
            <div className="panel">
              <div className="panel__head">
                <h2 className="panel__titulo">Responder</h2>
              </div>
              <div className="panel__cuerpo">
                {plantillas.datos?.datos?.length ? (
                  <div className="chips" style={{ marginBottom: 16 }}>
                    {plantillas.datos.datos.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        className="chip chip--plano"
                        onClick={() => setRespuesta(rellenar(t.cuerpo, p))}
                      >
                        {t.nombre}
                      </button>
                    ))}
                  </div>
                ) : null}

                <label className="campo">
                  <textarea
                    value={respuesta}
                    onChange={(e) => setRespuesta(e.target.value)}
                    style={{ minHeight: 190 }}
                    placeholder="Esta respuesta se envía al correo del ciudadano tal como se escriba aquí."
                  />
                  {envio.detalles?.respuesta ? (
                    <span className="campo__error">{envio.detalles.respuesta}</span>
                  ) : (
                    <span className="campo__nota">Al menos treinta caracteres.</span>
                  )}
                </label>

                <div style={{ padding: '14px 0' }}>
                  <Casilla
                    marcada={cerrar}
                    alCambiar={setCerrar}
                    etiqueta="Cerrar el radicado al enviar"
                  />
                </div>

                <div className="pnl__acciones">
                  <button
                    type="button"
                    className="btn btn--ghost btn--sm"
                    onClick={() => setTrasladando(!trasladando)}
                  >
                    Trasladar a otra dependencia
                  </button>
                  <button
                    type="button"
                    className="btn btn--green btn--sm"
                    onClick={responder}
                    disabled={envio.enCurso || respuesta.trim().length < 30}
                  >
                    {envio.enCurso ? <Girador /> : <Icon name="mail" size={16} stroke={1.7} />}
                    Enviar respuesta
                  </button>
                </div>

                {trasladando ? (
                  <div className="stack" style={{ gap: 14, marginTop: 22 }}>
                    <label className="campo">
                      <span className="campo__label">Dependencia</span>
                      <input
                        type="text"
                        value={dependencia}
                        onChange={(e) => setDependencia(e.target.value)}
                        placeholder="Secretaría de Movilidad"
                      />
                      {traslado.detalles?.dependencia ? (
                        <span className="campo__error">{traslado.detalles.dependencia}</span>
                      ) : null}
                    </label>
                    <label className="campo">
                      <span className="campo__label">Nota para el traslado</span>
                      <textarea
                        value={notaTraslado}
                        onChange={(e) => setNotaTraslado(e.target.value)}
                        style={{ minHeight: 90 }}
                      />
                    </label>
                    <button
                      type="button"
                      className="btn btn--ghost btn--sm"
                      onClick={trasladar}
                      disabled={traslado.enCurso || dependencia.trim().length < 3}
                    >
                      {traslado.enCurso ? <Girador /> : null}
                      Confirmar traslado
                    </button>
                  </div>
                ) : null}
              </div>
            </div>
          ) : null}
        </div>

        <aside className="stack" style={{ gap: 24 }}>
          <div className="panel">
            <div className="panel__head">
              <h2 className="panel__titulo">Trazabilidad</h2>
            </div>
            <div className="panel__cuerpo">
              {(p.linea ?? []).map((paso) => (
                <div
                  className="row"
                  key={paso.paso}
                  style={{ gap: 12, padding: '12px 0', alignItems: 'flex-start' }}
                >
                  <Icon
                    name={paso.cumplido ? 'checkCircle' : 'clock'}
                    size={18}
                    stroke={1.7}
                    style={{ color: paso.cumplido ? 'var(--green)' : 'var(--muted)', marginTop: 2 }}
                  />
                  <span>
                    <span className="tabla__principal">{paso.paso}</span>
                    <span className="tabla__nota">
                      {paso.fecha ? fecha(paso.fecha) : 'Pendiente'}
                    </span>
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="panel">
            <div className="panel__head">
              <h2 className="panel__titulo">Asignación</h2>
            </div>
            <div className="panel__cuerpo">
              <p className="t-small">
                {p.asignadoA
                  ? `${p.asignadoA.nombreCompleto} · ${p.asignadoA.correo}`
                  : 'Todavía sin asignar.'}
              </p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}

const fecha = (valor) =>
  valor
    ? new Date(valor).toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric' })
    : '—'

/**
 * Sustituye en la plantilla los marcadores que ya se conocen. `{{respuesta}}`
 * y `{{dependencia}}` se dejan a la vista: son justo lo que quien responde
 * tiene que escribir, y rellenarlos con un texto de relleno invitaría a
 * enviarlos tal cual.
 */
const rellenar = (cuerpo, pqrs) =>
  (cuerpo ?? '')
    .replaceAll('{{nombre}}', pqrs.ciudadano ?? '')
    .replaceAll('{{radicado}}', pqrs.radicado ?? '')
    .replaceAll('{{asunto}}', pqrs.asunto ?? '')

function Dato({ label, valor }) {
  return (
    <div>
      <p className="kpi__label" style={{ marginBottom: 4 }}>
        {label}
      </p>
      <p className="tabla__principal" style={{ margin: 0 }}>
        {valor || 'No aportado'}
      </p>
    </div>
  )
}
