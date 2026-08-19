import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'

import Icon from '@/compartido/ui/Icon.jsx'
import useAccion from '@/compartido/datos/useAccion.js'
import useSeo, { seoDePagina } from '@/compartido/datos/useSeo.js'
import { Girador } from '@/estados/ui/Esqueleto.jsx'
import { estadoDeSolicitud, estadoDePqrs, tramiteDelRadicado } from '../datos/tramites.js'
import '../estilos/contacto.css'

/**
 * Consulta del estado de un trámite.
 *
 * Pide el radicado y el correo con el que se radicó, no sólo el radicado. Los
 * radicados son correlativos —TUR-2026-0001, 0002…—, así que con uno solo se
 * podían recorrer todos: el asunto de cada PQRS, la respuesta de la Secretaría
 * y el motivo de cada rechazo son datos de quien los escribió.
 *
 * El radicado llega prellenado desde el enlace del correo de confirmación; el
 * correo lo escribe la persona, que es justo la prueba de que el trámite es
 * suyo.
 */
export default function ConsultarTramite() {
  const [parametros] = useSearchParams()
  const [radicado, setRadicado] = useState(parametros.get('radicado') ?? '')
  const [correo, setCorreo] = useState('')

  useSeo(
    useMemo(
      () =>
        seoDePagina({
          titulo: 'Consultar el estado de un trámite',
          descripcion:
            'Consulta el estado de tu solicitud de registro o de tu PQRS con el número de radicado.',
          ruta: '/consulta',
          /// Una página de consulta personal no aporta nada a un índice.
          indexable: false,
        }),
      [],
    ),
  )

  const consulta = useAccion((r, c) =>
    tramiteDelRadicado(r) === 'pqrs' ? estadoDePqrs(r, c) : estadoDeSolicitud(r, c),
  )

  const enviar = (evento) => {
    evento.preventDefault()
    consulta.ejecutar(radicado.trim().toUpperCase(), correo.trim())
  }

  const tramite = consulta.resultado

  return (
    <div className="page">
      <section className="shell page-head">
        <p className="t-eyebrow" style={{ marginBottom: 14 }}>
          Trámites
        </p>
        <div className="cabecera">
          <h1 className="t-h1">Consulta tu trámite</h1>
          <p className="t-sub" style={{ lineHeight: 1.65, marginBottom: 10 }}>
            Escribe el número de radicado que te llegó por correo y la dirección con la que
            radicaste. Sirve tanto para un registro de sitio como para una PQRS.
          </p>
        </div>
      </section>

      <section className="shell" style={{ paddingTop: 56, paddingBottom: 40 }}>
        <form className="stack" style={{ gap: 20, maxWidth: 640 }} onSubmit={enviar} noValidate>
          {consulta.error ? (
            <div className="avisoError" role="alert" style={{ marginTop: 0 }}>
              <Icon name="alert" size={18} stroke={1.7} />
              <div>
                <p style={{ margin: 0, fontWeight: 600 }}>{consulta.error.message}</p>
                {consulta.error.detalles ? (
                  <ul className="avisoError__lista">
                    {Object.entries(consulta.error.detalles).map(([clave, texto]) => (
                      <li key={clave}>{texto}</li>
                    ))}
                  </ul>
                ) : null}
              </div>
            </div>
          ) : null}

          <div className="grid grid--2" style={{ gap: 20 }}>
            <label className="campo">
              <span className="campo__label">Número de radicado</span>
              <input
                type="text"
                required
                value={radicado}
                onChange={(e) => setRadicado(e.target.value)}
                placeholder="TUR-2026-0001"
              />
              <span className="campo__nota">Empieza por TUR- si es un sitio, o por PQRS-.</span>
            </label>
            <label className="campo">
              <span className="campo__label">Correo con el que radicaste</span>
              <input
                type="email"
                required
                value={correo}
                onChange={(e) => setCorreo(e.target.value)}
                placeholder="tu@correo.com"
              />
            </label>
          </div>

          <div>
            <button
              type="submit"
              className="btn btn--green"
              style={{ height: 54 }}
              disabled={consulta.enCurso || !radicado.trim() || !correo.trim()}
            >
              {consulta.enCurso ? <Girador /> : <Icon name="search" size={18} stroke={1.8} />}
              {consulta.enCurso ? 'Consultando…' : 'Consultar'}
            </button>
          </div>
        </form>
      </section>

      {tramite ? (
        <section className="shell" style={{ paddingBottom: 80 }}>
          <div className="asideCard" style={{ maxWidth: 720 }}>
            <p className="t-eyebrow" style={{ marginBottom: 10 }}>
              {tramite.radicado}
            </p>
            <h2 className="t-h2" style={{ marginBottom: 8 }}>
              {tramite.asunto ?? tramite.nombreSitio}
            </h2>
            <p className="t-small" style={{ marginBottom: 24 }}>
              {tramite.tipoTexto ?? tramite.categoria} · radicado el{' '}
              {tramite.fechaRadicacionTexto}
              {tramite.fechaLimiteTexto ? ` · plazo hasta el ${tramite.fechaLimiteTexto}` : ''}
            </p>

            <Linea pasos={tramite.linea ?? []} />

            {tramite.respuesta ? (
              <div style={{ marginTop: 28 }}>
                <p className="filaDato__titulo">Respuesta de la Secretaría</p>
                <p className="t-body" style={{ color: 'var(--ink)', whiteSpace: 'pre-wrap' }}>
                  {tramite.respuesta}
                </p>
              </div>
            ) : null}

            {tramite.motivoRechazo ? (
              <div style={{ marginTop: 28 }}>
                <p className="filaDato__titulo">Motivo del rechazo</p>
                <p className="t-body" style={{ color: 'var(--ink)' }}>{tramite.motivoRechazo}</p>
              </div>
            ) : null}

            {tramite.observacion ? (
              <div style={{ marginTop: 28 }}>
                <p className="filaDato__titulo">Qué debes corregir</p>
                <p className="t-body" style={{ color: 'var(--ink)' }}>{tramite.observacion}</p>
              </div>
            ) : null}

            {tramite.dependenciaTraslado ? (
              <p className="t-small" style={{ marginTop: 24 }}>
                Trasladada a {tramite.dependenciaTraslado}, que responderá dentro del término legal.
              </p>
            ) : null}
          </div>
        </section>
      ) : null}
    </div>
  )
}

/** Los pasos del trámite, con los cumplidos en verde y el resto en gris. */
function Linea({ pasos }) {
  if (!pasos.length) return null

  return (
    <div className="stack" style={{ gap: 0 }}>
      {pasos.map((p) => (
        <div
          className="row"
          key={p.paso}
          style={{ gap: 14, padding: '14px 0', alignItems: 'flex-start' }}
        >
          <Icon
            name={p.cumplido ? 'checkCircle' : 'clock'}
            size={20}
            stroke={1.7}
            style={{ color: p.cumplido ? 'var(--green)' : 'var(--muted)', flex: '0 0 auto' }}
          />
          <span>
            <span className="filaDato__titulo">{p.paso}</span>
            <span className="filaDato__texto">
              {p.fecha
                ? new Date(p.fecha).toLocaleDateString('es-CO', {
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                  })
                : 'Pendiente'}
            </span>
          </span>
        </div>
      ))}
    </div>
  )
}
