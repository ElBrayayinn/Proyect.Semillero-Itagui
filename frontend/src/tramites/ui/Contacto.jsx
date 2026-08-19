import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import Icon from '@/compartido/ui/Icon.jsx'
import useAccion from '@/compartido/datos/useAccion.js'
import useSeo, { seoDePagina } from '@/compartido/datos/useSeo.js'
import { usePortal } from '@/compartido/datos/PortalContexto.jsx'
import { Girador } from '@/estados/ui/Esqueleto.jsx'
import { radicarPqrs, TIPOS_PQRS } from '../datos/tramites.js'
import '../estilos/contacto.css'

const VACIO = {
  tipo: 'PETICION',
  nombreCompleto: '',
  documento: '',
  correo: '',
  telefono: '',
  asunto: '',
  descripcion: '',
  aceptaTratamientoDatos: false,
}

/**
 * 14 Contacto y PQRS.
 *
 * Los tipos son los que reconoce el servidor, no una lista escrita aquí: el
 * término legal de respuesta se calcula a partir del tipo, así que ofrecer uno
 * que la API no admite sería prometer un plazo que nadie va a contar.
 */
export default function Contacto() {
  const navegar = useNavigate()
  const { configuracion } = usePortal()
  const [form, setForm] = useState(VACIO)
  const [adjuntos, setAdjuntos] = useState([])

  useSeo(
    useMemo(
      () =>
        seoDePagina({
          titulo: 'Contacto y PQRS',
          descripcion:
            'Radica en línea tu petición, queja, reclamo o sugerencia sobre el portal turístico de Itagüí.',
          ruta: '/contacto',
        }),
      [],
    ),
  )

  const envio = useAccion(radicarPqrs)

  const campo = (nombre) => ({
    value: form[nombre],
    onChange: (e) => setForm((f) => ({ ...f, [nombre]: e.target.value })),
    'aria-invalid': Boolean(envio.detalles?.[nombre]) || undefined,
  })

  const enviar = async (evento) => {
    evento.preventDefault()
    const respuesta = await envio.ejecutar(form, { adjuntos })
    if (respuesta) {
      navegar('/confirmacion', { state: { radicado: respuesta.radicado, tipo: 'pqrs' } })
    }
  }

  const contacto = configuracion?.datosInstitucionales

  return (
    <div className="page">
      <section className="shell page-head">
        <p className="t-eyebrow" style={{ marginBottom: 14 }}>
          Contacto
        </p>
        <div className="cabecera">
          <h1 className="t-h1">Escríbele a la Secretaría</h1>
          <p className="t-sub" style={{ lineHeight: 1.65, marginBottom: 10 }}>
            Radica en línea tu petición, queja, reclamo o sugerencia sobre el portal, los sitios
            registrados o la agenda cultural. Recibirás un número de radicado por correo.
          </p>
          {/* Mucha gente llega aquí a preguntar por algo que ya radicó. La
              salida a la consulta tiene que estar antes del formulario, no
              después de que haya vuelto a escribirlo todo. */}
          <p className="t-small" style={{ marginTop: 8 }}>
            ¿Ya radicaste? <Link to="/consulta">Consulta el estado de tu trámite</Link> con el
            número que te llegó por correo.
          </p>
        </div>
      </section>

      <section className="shell" style={{ paddingTop: 64 }}>
        <div className="contacto">
          <form className="contacto__form" onSubmit={enviar} noValidate>
            <fieldset className="bloque" disabled={envio.enCurso}>
              <legend className="bloque__titulo">Tu solicitud</legend>

              <p className="campo__label" style={{ marginBottom: 12 }}>
                Tipo de solicitud
              </p>
              <div className="chips" style={{ marginBottom: 28 }}>
                {TIPOS_PQRS.map((t) => (
                  <label
                    key={t.valor}
                    className={`chip ${form.tipo === t.valor ? 'is-activo' : ''}`}
                  >
                    <input
                      type="radio"
                      name="tipo"
                      value={t.valor}
                      checked={form.tipo === t.valor}
                      onChange={() => setForm((f) => ({ ...f, tipo: t.valor }))}
                      className="sr-only"
                    />
                    {t.texto}
                  </label>
                ))}
              </div>

              {/* Un campo inválido puede estar más abajo del pliegue: el aviso
                  enumera qué falta, no sólo que algo falló. */}
              {envio.error ? (
                <div className="avisoError" role="alert" style={{ marginTop: 0, marginBottom: 24 }}>
                  <Icon name="alert" size={18} stroke={1.7} />
                  <div>
                    <p style={{ margin: 0, fontWeight: 600 }}>{envio.error.message}</p>
                    {envio.detalles ? (
                      <ul className="avisoError__lista">
                        {Object.entries(envio.detalles).map(([clave, texto]) => (
                          <li key={clave}>{texto}</li>
                        ))}
                      </ul>
                    ) : null}
                  </div>
                </div>
              ) : null}

              <div className="stack" style={{ gap: 20 }}>
                <div className="grid grid--2" style={{ gap: 20 }}>
                  <Campo etiqueta="Nombre completo" error={envio.detalles?.nombreCompleto}>
                    <input type="text" required placeholder="Nombre y apellidos" {...campo('nombreCompleto')} />
                  </Campo>
                  <Campo etiqueta="Documento de identidad" error={envio.detalles?.documento}>
                    <input type="text" placeholder="C. C. 0000000000" {...campo('documento')} />
                  </Campo>
                </div>
                <div className="grid grid--2" style={{ gap: 20 }}>
                  <Campo etiqueta="Correo electrónico" error={envio.detalles?.correo}>
                    <input type="email" required placeholder="tu@correo.com" {...campo('correo')} />
                  </Campo>
                  <Campo etiqueta="Teléfono" error={envio.detalles?.telefono}>
                    <input type="tel" placeholder="(604) 000 00 00" {...campo('telefono')} />
                  </Campo>
                </div>
                <Campo etiqueta="Asunto" error={envio.detalles?.asunto}>
                  <input
                    type="text"
                    required
                    placeholder="Resume tu solicitud en una línea"
                    {...campo('asunto')}
                  />
                </Campo>
                <Campo
                  etiqueta="Descripción"
                  nota="Al menos treinta caracteres."
                  error={envio.detalles?.descripcion}
                >
                  <textarea required placeholder="Cuéntanos con detalle qué necesitas." {...campo('descripcion')} />
                </Campo>

                <div className="zonaCarga zonaCarga--compacta">
                  <Icon name="upload" size={22} stroke={1.5} style={{ color: 'var(--blue)' }} />
                  <p className="zonaCarga__titulo">
                    {adjuntos.length
                      ? `${adjuntos.length} ${adjuntos.length === 1 ? 'archivo adjunto' : 'archivos adjuntos'}`
                      : 'Adjuntar soporte (opcional)'}
                  </p>
                  <p className="t-small">
                    {adjuntos.length
                      ? adjuntos.map((a) => a.name).join(', ')
                      : 'PDF o imagen, hasta cinco archivos.'}
                  </p>
                  <input
                    type="file"
                    multiple
                    accept="image/*,application/pdf"
                    className="zonaCarga__input"
                    onChange={(e) => setAdjuntos(Array.from(e.target.files ?? []).slice(0, 5))}
                  />
                </div>

                <label className="pref">
                  <input
                    type="checkbox"
                    checked={form.aceptaTratamientoDatos}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, aceptaTratamientoDatos: e.target.checked }))
                    }
                  />
                  <span>
                    <span className="pref__titulo">Autorizo el tratamiento de datos</span>
                    <span className="pref__nota">
                      Según la política de privacidad de la Alcaldía de Itagüí y la Ley 1581 de 2012.
                    </span>
                    {envio.detalles?.aceptaTratamientoDatos ? (
                      <span className="campo__error">{envio.detalles.aceptaTratamientoDatos}</span>
                    ) : null}
                  </span>
                </label>
              </div>
            </fieldset>

            <button
              type="submit"
              className="btn btn--green"
              style={{ height: 56, fontSize: 17 }}
              disabled={envio.enCurso}
            >
              {envio.enCurso ? <Girador /> : null}
              {envio.enCurso ? 'Radicando…' : 'Radicar solicitud'}
            </button>
          </form>

          <aside className="aside">
            <div className="asideCard">
              <p className="asideCard__titulo">Otros canales</p>
              {/* Dirección, teléfono y correo salen de la configuración que la
                  Secretaría edita en el panel. Escritos aquí, el día que cambie
                  la extensión el portal seguiría dando la vieja. */}
              <Canal
                icono="pin"
                titulo="Punto de información turística"
                texto={
                  contacto
                    ? [contacto.direccion, contacto.horarioAtencion].filter(Boolean).join('. ')
                    : null
                }
              />
              <Canal icono="phone" titulo="Línea de atención" texto={contacto?.telefono} />
              <Canal icono="mail" titulo="Correo institucional" texto={contacto?.correo} />
              <Canal
                icono="clock"
                titulo="Tiempo de respuesta"
                texto="El término lo fija la Ley 1755 de 2015 según el tipo de solicitud. Al radicar te confirmamos la fecha exacta."
              />
            </div>
          </aside>
        </div>
      </section>
    </div>
  )
}

function Canal({ icono, titulo, texto }) {
  if (!texto) return null
  return (
    <div className="canal">
      <Icon name={icono} size={19} stroke={1.5} className="filaDato__icon" />
      <div>
        <p className="filaDato__titulo">{titulo}</p>
        <p className="filaDato__texto">{texto}</p>
      </div>
    </div>
  )
}

function Campo({ etiqueta, nota, error, children }) {
  return (
    <label className="campo">
      <span className="campo__label">{etiqueta}</span>
      {children}
      {error ? (
        <span className="campo__error">{error}</span>
      ) : nota ? (
        <span className="campo__nota">{nota}</span>
      ) : null}
    </label>
  )
}
