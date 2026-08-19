import { useEffect, useState } from 'react'

import Icon from '@/compartido/ui/Icon.jsx'
import useConsulta from '@/compartido/datos/useConsulta.js'
import useAccion from '@/compartido/datos/useAccion.js'
import { Bloque, Girador } from '@/estados/ui/Esqueleto.jsx'
import ErrorCarga from '@/estados/ui/ErrorCarga.jsx'
import { leerConfiguracionAdmin, guardarConfiguracion } from '../datos/panel.js'
import '../estilos/panel.css'

/** Banderas del portal, en el orden en que se explican solas. */
const BANDERAS = [
  { clave: 'registroPublicoHabilitado', titulo: 'Permitir el registro público de sitios' },
  { clave: 'permitirResenas', titulo: 'Reseñas de visitantes' },
  { clave: 'mostrarAbiertoAhora', titulo: 'Mostrar «abierto ahora» en las fichas' },
  { clave: 'versionInglesActiva', titulo: 'Versión en inglés del portal' },
  { clave: 'modoMantenimiento', titulo: 'Modo mantenimiento' },
]

/**
 * 37 Configuración del portal.
 *
 * Se envía sólo lo que cambió. Mandar el objeto entero en cada guardado haría
 * que la bitácora registrara como modificadas claves que nadie tocó, y esta
 * pantalla existe precisamente para poder saber quién cerró el registro
 * público o quién puso el portal en mantenimiento.
 */
export default function Configuracion() {
  const consulta = useConsulta(leerConfiguracionAdmin, [])
  const guardado = useAccion(guardarConfiguracion)

  const [form, setForm] = useState(null)

  useEffect(() => {
    if (consulta.datos) setForm(consulta.datos.datos)
  }, [consulta.datos])

  if (consulta.error) {
    return (
      <div className="pnl">
        <ErrorCarga
          error={consulta.error}
          recargar={consulta.recargar}
          volverA="/admin"
          textoVolver="Volver al panel"
        />
      </div>
    )
  }

  if (consulta.cargando || !form) {
    return (
      <div className="pnl" aria-busy="true">
        <Bloque alto={620} radio={18} />
      </div>
    )
  }

  const original = consulta.datos.datos
  const descripciones = Object.fromEntries(
    (consulta.datos.claves ?? []).map((c) => [c.clave, c.descripcion]),
  )
  const editables = new Set(
    (consulta.datos.claves ?? []).filter((c) => c.editable).map((c) => c.clave),
  )

  /// Comparar en JSON basta: son valores de configuración, no grafos con ciclos.
  const cambiadas = Object.keys(form).filter(
    (clave) =>
      editables.has(clave) && JSON.stringify(form[clave]) !== JSON.stringify(original[clave]),
  )

  const poner = (clave, valor) => setForm((f) => ({ ...f, [clave]: valor }))

  const ponerEn = (clave, campo, valor) =>
    setForm((f) => ({ ...f, [clave]: { ...f[clave], [campo]: valor } }))

  const guardar = async () => {
    if (!cambiadas.length) return
    const cambios = Object.fromEntries(cambiadas.map((clave) => [clave, form[clave]]))
    if (await guardado.ejecutar(cambios)) consulta.recargar()
  }

  const institucionales = form.datosInstitucionales ?? {}
  const seo = form.seo ?? {}
  const integraciones = form.integraciones ?? {}

  return (
    <div className="pnl">
      <div className="pnl__head">
        <div>
          <h1 className="pnl__titulo">Configuración</h1>
          <p className="pnl__bajada">
            Ajustes generales del portal. Cada cambio queda registrado con tu usuario y su valor
            anterior en la bitácora de auditoría.
          </p>
        </div>
        <div className="pnl__acciones">
          <button
            type="button"
            className="btn btn--green btn--sm"
            onClick={guardar}
            disabled={guardado.enCurso || !cambiadas.length}
          >
            {guardado.enCurso ? <Girador /> : null}
            {guardado.enCurso
              ? 'Guardando…'
              : cambiadas.length
                ? `Guardar ${cambiadas.length} ${cambiadas.length === 1 ? 'cambio' : 'cambios'}`
                : 'Sin cambios'}
          </button>
        </div>
      </div>

      {guardado.error ? (
        <p className="pnl__aviso" role="alert">
          <Icon name="alert" size={17} stroke={1.7} />
          {guardado.error.message}
        </p>
      ) : null}

      <div className="editor">
        <div className="stack" style={{ gap: 24 }}>
          <div className="panel">
            <div className="panel__head">
              <h2 className="panel__titulo">Datos institucionales</h2>
            </div>
            <div className="panel__cuerpo editor__campos">
              <div className="grid grid--2" style={{ gap: 20 }}>
                <Campo etiqueta="Nombre del portal">
                  <input
                    type="text"
                    value={institucionales.nombrePortal ?? ''}
                    onChange={(e) => ponerEn('datosInstitucionales', 'nombrePortal', e.target.value)}
                  />
                </Campo>
                <Campo etiqueta="Dependencia responsable">
                  <input
                    type="text"
                    value={institucionales.dependencia ?? ''}
                    onChange={(e) => ponerEn('datosInstitucionales', 'dependencia', e.target.value)}
                  />
                </Campo>
                <Campo etiqueta="Correo de contacto">
                  <input
                    type="email"
                    value={institucionales.correo ?? ''}
                    onChange={(e) => ponerEn('datosInstitucionales', 'correo', e.target.value)}
                  />
                </Campo>
                <Campo etiqueta="Teléfono">
                  <input
                    type="tel"
                    value={institucionales.telefono ?? ''}
                    onChange={(e) => ponerEn('datosInstitucionales', 'telefono', e.target.value)}
                  />
                </Campo>
                <Campo etiqueta="Dirección">
                  <input
                    type="text"
                    value={institucionales.direccion ?? ''}
                    onChange={(e) => ponerEn('datosInstitucionales', 'direccion', e.target.value)}
                  />
                </Campo>
                <Campo etiqueta="Horario de atención">
                  <input
                    type="text"
                    value={institucionales.horarioAtencion ?? ''}
                    onChange={(e) =>
                      ponerEn('datosInstitucionales', 'horarioAtencion', e.target.value)
                    }
                  />
                </Campo>
                <Campo etiqueta="NIT">
                  <input
                    type="text"
                    value={institucionales.nit ?? ''}
                    onChange={(e) => ponerEn('datosInstitucionales', 'nit', e.target.value)}
                  />
                </Campo>
              </div>
              {guardado.detalles?.datosInstitucionales ? (
                <span className="campo__error">{guardado.detalles.datosInstitucionales}</span>
              ) : (
                <p className="t-small" style={{ fontSize: 13 }}>
                  {descripciones.datosInstitucionales}
                </p>
              )}
            </div>
          </div>

          <div className="panel">
            <div className="panel__head">
              <h2 className="panel__titulo">Funciones del portal</h2>
            </div>
            <div className="panel__cuerpo">
              {BANDERAS.map((b) => (
                <div className="ajuste" key={b.clave}>
                  <span>
                    <span className="filaDato__titulo">{b.titulo}</span>
                    <span className="filaDato__texto">{descripciones[b.clave]}</span>
                  </span>
                  <button
                    type="button"
                    className={`interruptor ${form[b.clave] ? 'is-on' : ''}`}
                    aria-pressed={Boolean(form[b.clave])}
                    aria-label={b.titulo}
                    onClick={() => poner(b.clave, !form[b.clave])}
                  />
                </div>
              ))}

              {/* El aviso sólo importa si el modo mantenimiento está encendido
                  o va a encenderse; se muestra siempre para poder redactarlo
                  antes de cerrar el portal, no después. */}
              <div style={{ paddingTop: 18 }}>
                <Campo
                  etiqueta="Aviso que se muestra en mantenimiento"
                  error={guardado.detalles?.avisoMantenimiento}
                >
                  <textarea
                    value={form.avisoMantenimiento ?? ''}
                    onChange={(e) => poner('avisoMantenimiento', e.target.value)}
                    style={{ minHeight: 80 }}
                  />
                </Campo>
              </div>
            </div>
          </div>

          <div className="panel">
            <div className="panel__head">
              <h2 className="panel__titulo">SEO por defecto</h2>
            </div>
            <div className="panel__cuerpo editor__campos">
              <Campo
                etiqueta="Título por defecto"
                nota="Hasta 70 caracteres. Lo usan las páginas que no traen el suyo."
              >
                <input
                  type="text"
                  maxLength={70}
                  value={seo.tituloPorDefecto ?? ''}
                  onChange={(e) => ponerEn('seo', 'tituloPorDefecto', e.target.value)}
                />
              </Campo>
              <Campo etiqueta="Descripción por defecto" nota="Entre 50 y 180 caracteres.">
                <textarea
                  maxLength={180}
                  style={{ minHeight: 90 }}
                  value={seo.descripcionPorDefecto ?? ''}
                  onChange={(e) => ponerEn('seo', 'descripcionPorDefecto', e.target.value)}
                />
              </Campo>
              <div className="grid grid--2" style={{ gap: 20 }}>
                <Campo etiqueta="Imagen para compartir">
                  <input
                    type="text"
                    value={seo.imagenPorDefecto ?? ''}
                    onChange={(e) => ponerEn('seo', 'imagenPorDefecto', e.target.value)}
                  />
                </Campo>
                <Campo etiqueta="Cuenta de X / Twitter">
                  <input
                    type="text"
                    value={seo.twitter ?? ''}
                    onChange={(e) => ponerEn('seo', 'twitter', e.target.value)}
                  />
                </Campo>
              </div>
              {guardado.detalles?.seo ? (
                <span className="campo__error">{guardado.detalles.seo}</span>
              ) : null}
            </div>
          </div>
        </div>

        <aside className="stack" style={{ gap: 24 }}>
          <div className="panel">
            <div className="panel__head">
              <h2 className="panel__titulo">Integraciones</h2>
            </div>
            <div className="panel__cuerpo">
              {Object.entries(integraciones).map(([clave, valor]) => (
                <div className="ajuste" key={clave}>
                  <span>
                    <span className="filaDato__titulo">{nombreDeIntegracion(clave)}</span>
                    <span className="filaDato__texto">{valor.nota}</span>
                  </span>
                  <button
                    type="button"
                    className={`interruptor ${valor.activa ? 'is-on' : ''}`}
                    aria-pressed={Boolean(valor.activa)}
                    aria-label={nombreDeIntegracion(clave)}
                    onClick={() =>
                      poner('integraciones', {
                        ...integraciones,
                        [clave]: { ...valor, activa: !valor.activa },
                      })
                    }
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="panel">
            <div className="panel__head">
              <h2 className="panel__titulo">Cartografía</h2>
            </div>
            <div className="panel__cuerpo editor__campos">
              <Campo etiqueta="Capa base" nota="Plantilla de teselas con {z}/{x}/{y}.">
                <input
                  type="text"
                  value={form.cartografia?.capaBase ?? ''}
                  onChange={(e) => ponerEn('cartografia', 'capaBase', e.target.value)}
                />
              </Campo>
              <Campo etiqueta="Atribución">
                <input
                  type="text"
                  value={form.cartografia?.atribucion ?? ''}
                  onChange={(e) => ponerEn('cartografia', 'atribucion', e.target.value)}
                />
              </Campo>
              <Campo etiqueta="Zoom inicial">
                <input
                  type="number"
                  min={1}
                  max={22}
                  value={form.cartografia?.zoom ?? 14}
                  onChange={(e) => ponerEn('cartografia', 'zoom', Number(e.target.value))}
                />
              </Campo>
              {guardado.detalles?.cartografia ? (
                <span className="campo__error">{guardado.detalles.cartografia}</span>
              ) : null}
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}

/**
 * Rótulo de cada integración. Se nombran una a una porque derivarlo de la
 * clave no da un texto presentable: las siglas se deshacen en letras sueltas
 * («cartografiaIGAC» → «cartografia i g a c») y las tildes se pierden. Una
 * clave que no esté aquí cae al derivado, que al menos es legible.
 */
const NOMBRES_INTEGRACION = {
  boletin: 'Boletín',
  analitica: 'Analítica',
  cartografiaIGAC: 'Cartografía IGAC',
  ventanillaUnica: 'Ventanilla única',
}

const nombreDeIntegracion = (clave) => {
  if (NOMBRES_INTEGRACION[clave]) return NOMBRES_INTEGRACION[clave]
  const conEspacios = clave.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase()
  return conEspacios.charAt(0).toUpperCase() + conEspacios.slice(1)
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
