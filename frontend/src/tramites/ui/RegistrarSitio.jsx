import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import Icon from '@/compartido/ui/Icon.jsx'
import Desplegable from '@/compartido/ui/Desplegable.jsx'
import useConsulta from '@/compartido/datos/useConsulta.js'
import useAccion from '@/compartido/datos/useAccion.js'
import useSeo, { seoDePagina } from '@/compartido/datos/useSeo.js'
import { usePortal } from '@/compartido/datos/PortalContexto.jsx'
import { Girador } from '@/estados/ui/Esqueleto.jsx'
import { listarCategorias, listarComunas } from '@/sitios/datos/sitios.js'
import { registrarSitio, PASOS_REGISTRO } from '../datos/tramites.js'
import '../estilos/registrar-sitio.css'

const VACIO = {
  nombreSitio: '',
  categoriaId: '',
  entradilla: '',
  direccion: '',
  comuna: '',
  telefono: '',
  correo: '',
  horarioTexto: '',
  sitioWebORed: '',
  solicitanteNombre: '',
  solicitanteRol: '',
  solicitanteDocumento: '',
  rnt: '',
  aceptaTratamientoDatos: false,
}

/**
 * 21 Registrar un sitio.
 *
 * El servidor devuelve los errores campo por campo en `detalles`, así que el
 * formulario no valida por su cuenta más allá de lo que el navegador ya hace:
 * duplicar las reglas aquí garantizaría que un día digan cosas distintas.
 */
export default function RegistrarSitio() {
  const [paso, setPaso] = useState(0)
  const [form, setForm] = useState(VACIO)
  const [fotos, setFotos] = useState([])
  const [camara, setCamara] = useState(null)
  const navegar = useNavigate()
  const { configuracion } = usePortal()

  useSeo(
    useMemo(
      () =>
        seoDePagina({
          titulo: 'Registrar un sitio en el inventario turístico',
          descripcion:
            'Formulario oficial para comercios, espacios culturales y prestadores turísticos de Itagüí.',
          ruta: '/registrar',
        }),
      [],
    ),
  )

  const categorias = useConsulta(listarCategorias, [])
  const comunas = useConsulta(listarComunas, [])
  const envio = useAccion(registrarSitio)

  const campo = (nombre) => ({
    value: form[nombre],
    onChange: (e) => setForm((f) => ({ ...f, [nombre]: e.target.value })),
    'aria-invalid': Boolean(envio.detalles?.[nombre]) || undefined,
  })

  const enviar = async (evento) => {
    evento.preventDefault()
    const respuesta = await envio.ejecutar(form, {
      fotos,
      camaraComercio: camara ? [camara] : [],
    })

    /// El radicado viaja a la confirmación: es lo único que la persona se lleva.
    if (respuesta) {
      navegar('/confirmacion', {
        state: { radicado: respuesta.radicado, tipo: 'solicitud' },
      })
    }
  }

  const contacto = configuracion?.datosInstitucionales

  return (
    <div className="page">
      <section className="shell page-head">
        <p className="t-eyebrow" style={{ marginBottom: 14 }}>
          Registro de sitios
        </p>
        <div className="cabecera">
          <h1 className="t-h1">Registra un sitio en el inventario</h1>
          <p className="t-sub" style={{ lineHeight: 1.65, marginBottom: 10 }}>
            Formulario oficial para comercios, espacios culturales y prestadores turísticos del
            municipio. La Secretaría verifica cada solicitud en cinco días hábiles.
          </p>
        </div>
      </section>

      <section className="shell" style={{ paddingTop: 64 }}>
        <div className="registro">
          <form className="registro__form" onSubmit={enviar} noValidate>
            <ol className="registro__pasos">
              {PASOS_REGISTRO.map((p, i) => (
                <li key={p} className={`registro__paso ${i === paso ? 'is-activo' : ''}`}>
                  <span className="registro__pasoN">
                    {i < paso ? <Icon name="check" size={13} stroke={2.6} /> : i + 1}
                  </span>
                  <span>{p}</span>
                </li>
              ))}
            </ol>

            {paso === 0 ? (
              <fieldset className="bloque">
                <legend className="bloque__titulo">Datos del sitio</legend>
                <div className="stack" style={{ gap: 20 }}>
                  <Campo
                    etiqueta="Nombre del sitio o establecimiento"
                    error={envio.detalles?.nombreSitio}
                  >
                    <input type="text" required placeholder="Fonda La Cuadra" {...campo('nombreSitio')} />
                  </Campo>

                  <div className="grid grid--2" style={{ gap: 20 }}>
                    <Campo etiqueta="Categoría" error={envio.detalles?.categoriaId}>
                      <Desplegable
                        aria="Categoría del sitio"
                        valor={form.categoriaId}
                        marcador={categorias.cargando ? 'Cargando…' : 'Selecciona una categoría'}
                        opciones={(categorias.datos ?? []).map((c) => ({
                          valor: c.id,
                          texto: c.nombre,
                        }))}
                        alCambiar={(v) => setForm((f) => ({ ...f, categoriaId: v }))}
                      />
                    </Campo>

                    <Campo
                      etiqueta="Registro Nacional de Turismo"
                      nota="Obligatorio si registras un alojamiento."
                      error={envio.detalles?.rnt}
                    >
                      <input type="text" placeholder="RNT-000000" {...campo('rnt')} />
                    </Campo>
                  </div>

                  <Campo
                    etiqueta="Descripción"
                    nota="Entre 40 y 600 caracteres."
                    error={envio.detalles?.entradilla}
                  >
                    <textarea
                      required
                      maxLength={600}
                      placeholder="Cuenta en pocas líneas qué ofrece el sitio, desde cuándo existe y qué lo distingue."
                      {...campo('entradilla')}
                    />
                  </Campo>
                </div>
              </fieldset>
            ) : null}

            {paso === 1 ? (
              <fieldset className="bloque">
                <legend className="bloque__titulo">Ubicación y contacto</legend>
                <div className="stack" style={{ gap: 20 }}>
                  <div className="grid grid--2" style={{ gap: 20 }}>
                    <Campo etiqueta="Dirección" error={envio.detalles?.direccion}>
                      <input type="text" required placeholder="Calle 50 n.º 51-20" {...campo('direccion')} />
                    </Campo>

                    <Campo etiqueta="Comuna o corregimiento" error={envio.detalles?.comuna}>
                      {/* `/sitios/comunas` devuelve `{comuna, totalSitios}`:
                          el nombre es `comuna`, no `nombre`. */}
                      <Desplegable
                        aria="Comuna o corregimiento"
                        valor={form.comuna}
                        opciones={(comunas.datos ?? []).map((c) => ({
                          valor: c.comuna,
                          texto: c.comuna,
                        }))}
                        alCambiar={(v) => setForm((f) => ({ ...f, comuna: v }))}
                      />
                    </Campo>
                  </div>

                  <div className="grid grid--2" style={{ gap: 20 }}>
                    <Campo etiqueta="Teléfono de contacto" error={envio.detalles?.telefono}>
                      <input type="tel" required placeholder="(604) 000 00 00" {...campo('telefono')} />
                    </Campo>
                    <Campo etiqueta="Correo electrónico" error={envio.detalles?.correo}>
                      <input type="email" required placeholder="contacto@sitio.com" {...campo('correo')} />
                    </Campo>
                  </div>

                  <Campo etiqueta="Horario de atención" error={envio.detalles?.horarioTexto}>
                    <input
                      type="text"
                      placeholder="Lunes a sábado · 8 a. m. – 6 p. m."
                      {...campo('horarioTexto')}
                    />
                  </Campo>

                  <Campo etiqueta="Sitio web o red social" error={envio.detalles?.sitioWebORed}>
                    <input type="text" placeholder="instagram.com/tusitio" {...campo('sitioWebORed')} />
                  </Campo>

                  <div className="grid grid--2" style={{ gap: 20 }}>
                    <Campo etiqueta="Tu nombre completo" error={envio.detalles?.solicitanteNombre}>
                      <input type="text" required {...campo('solicitanteNombre')} />
                    </Campo>
                    <Campo
                      etiqueta="Tu relación con el sitio"
                      nota="Propietario, administrador, gestor cultural…"
                      error={envio.detalles?.solicitanteRol}
                    >
                      <input type="text" {...campo('solicitanteRol')} />
                    </Campo>
                  </div>
                </div>
              </fieldset>
            ) : null}

            {paso === 2 ? (
              <fieldset className="bloque">
                <legend className="bloque__titulo">Documentos y fotografías</legend>
                <div className="stack" style={{ gap: 20 }}>
                  <div className="zonaCarga">
                    <Icon name="upload" size={28} stroke={1.5} style={{ color: 'var(--blue)' }} />
                    <p className="zonaCarga__titulo">
                      {fotos.length
                        ? `${fotos.length} ${fotos.length === 1 ? 'fotografía elegida' : 'fotografías elegidas'}`
                        : 'Arrastra tus fotografías aquí'}
                    </p>
                    <p className="t-small">JPG o PNG, mínimo 1600 px de ancho. Hasta ocho archivos.</p>
                    <input
                      type="file"
                      multiple
                      accept="image/*"
                      className="zonaCarga__input"
                      onChange={(e) => setFotos([...e.target.files].slice(0, 8))}
                    />
                  </div>

                  <div className="zonaCarga zonaCarga--compacta">
                    <Icon name="file" size={22} stroke={1.5} style={{ color: 'var(--blue)' }} />
                    <p className="zonaCarga__titulo">
                      {camara ? camara.name : 'Cámara de comercio o RNT'}
                    </p>
                    <p className="t-small">PDF de máximo 5 MB.</p>
                    <input
                      type="file"
                      accept="application/pdf"
                      className="zonaCarga__input"
                      onChange={(e) => setCamara(e.target.files[0] ?? null)}
                    />
                  </div>

                  <label className="pref">
                    <input
                      type="checkbox"
                      required
                      checked={form.aceptaTratamientoDatos}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, aceptaTratamientoDatos: e.target.checked }))
                      }
                    />
                    <span>
                      <span className="pref__titulo">Autorizo el tratamiento de datos</span>
                      <span className="pref__nota">
                        Según la política de privacidad de la Alcaldía de Itagüí y la Ley 1581 de
                        2012.
                      </span>
                    </span>
                  </label>
                  {envio.detalles?.aceptaTratamientoDatos ? (
                    <p className="campo__error">{envio.detalles.aceptaTratamientoDatos}</p>
                  ) : null}
                </div>
              </fieldset>
            ) : null}

            <div className="formAcciones">
              {paso > 0 ? (
                <button type="button" className="btn btn--ghost" onClick={() => setPaso(paso - 1)}>
                  <Icon name="chevronLeft" size={16} stroke={2} />
                  Atrás
                </button>
              ) : null}
              {paso < PASOS_REGISTRO.length - 1 ? (
                <button type="button" className="btn btn--green" onClick={() => setPaso(paso + 1)}>
                  Continuar <Icon name="arrowRight" size={17} stroke={1.8} />
                </button>
              ) : (
                <button type="submit" className="btn btn--green" disabled={envio.enCurso}>
                  {envio.enCurso ? <Girador /> : null}
                  {envio.enCurso ? 'Enviando…' : 'Enviar solicitud'}
                </button>
              )}
            </div>

            {/* Un error de validación puede venir de un campo de otro paso: el
                aviso dice qué falta, no sólo que algo falló. */}
            {envio.error ? (
              <div className="avisoError" role="alert">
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
          </form>

          <aside className="aside">
            <div className="asideCard">
              <p className="asideCard__titulo">Cómo funciona</p>
              <ol className="tramite">
                <Etapa n={1} titulo="Envías la solicitud">
                  Recibes un número de radicado por correo.
                </Etapa>
                <Etapa n={2} titulo="Verificación">
                  La Secretaría revisa documentos y visita el sitio si hace falta.
                </Etapa>
                <Etapa n={3} titulo="Publicación">
                  En cinco días hábiles el sitio aparece en el inventario.
                </Etapa>
              </ol>

              <div className="avisoCard">
                <Icon
                  name="info"
                  size={18}
                  stroke={1.6}
                  style={{ color: 'var(--blue)', flex: '0 0 auto' }}
                />
                <p className="t-small" style={{ margin: 0 }}>
                  El registro no tiene costo. Si te piden dinero por aparecer en el portal,
                  repórtalo{contacto?.telefono ? ` en la línea ${contacto.telefono}` : ''}.
                </p>
              </div>
            </div>
          </aside>
        </div>
      </section>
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

function Etapa({ n, titulo, children }) {
  return (
    <li className="tramite__fila">
      <span className="tramite__n">{n}</span>
      <span>
        <span className="filaDato__titulo">{titulo}</span>
        <span className="filaDato__texto">{children}</span>
      </span>
    </li>
  )
}
