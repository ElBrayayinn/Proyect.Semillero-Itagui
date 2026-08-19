import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'

import ImageSlot from '@/compartido/ui/ImageSlot.jsx'
import Icon from '@/compartido/ui/Icon.jsx'
import Desplegable from '@/compartido/ui/Desplegable.jsx'
import CampoFecha from '@/compartido/ui/CampoFecha.jsx'
import CampoHora from '@/compartido/ui/CampoHora.jsx'
import api from '@/compartido/datos/api.js'
import useConsulta from '@/compartido/datos/useConsulta.js'
import useAccion from '@/compartido/datos/useAccion.js'
import { Bloque, Girador } from '@/estados/ui/Esqueleto.jsx'
import ErrorCarga from '@/estados/ui/ErrorCarga.jsx'
import { FILTROS, TODAS } from '@/agenda/datos/eventos.js'
import SelectorDeFotos from './SelectorDeFotos.jsx'
import useSesion from '../datos/SesionContexto.jsx'
import {
  detalleEventoAdmin,
  crearEvento,
  actualizarEvento,
  cambiarEstadoEvento,
  ESTADOS_EVENTO,
} from '../datos/panel.js'
import '../estilos/panel.css'

const CATEGORIAS = FILTROS.filter((f) => f.valor !== TODAS.valor)

const VACIO = {
  titulo: '',
  descripcion: '',
  categoriaEvento: '',
  fecha: '',
  horaInicio: '18:00',
  duracionMinutos: 120,
  todoElDia: false,
  lugarTexto: '',
  direccionTexto: '',
  entradaLibre: true,
  costo: '',
  aforo: '',
  requiereInscripcion: false,
  urlInscripcion: '',
  publico: '',
  organizador: '',
  programacion: [],
  destacadoEnPortada: false,
  enviarAlBoletin: true,
  cierreDeVias: { aplica: false, tramo: '' },
  imagenPortadaId: null,
}

/**
 * 31 Editor de evento.
 *
 * El cierre de vías es el único campo del editor que dispara algo fuera del
 * portal: al publicar, el servidor avisa a Movilidad. Por eso está aquí arriba
 * y no escondido entre los ajustes de difusión.
 */
export default function EditorEvento() {
  const { slug: parametro } = useParams()
  const nuevo = parametro === 'nuevo'
  const navegar = useNavigate()
  const { puede } = useSesion()

  const consulta = useConsulta(
    useCallback((senal) => detalleEventoAdmin(parametro, senal), [parametro]),
    [parametro],
    { activo: !nuevo },
  )

  const guardado = useAccion(nuevo ? crearEvento : actualizarEvento)
  const publicacion = useAccion(cambiarEstadoEvento)

  const [form, setForm] = useState(VACIO)
  const [sucio, setSucio] = useState(false)
  const [eligiendoPortada, setEligiendoPortada] = useState(false)
  /// La portada elegida sin recargar todavia no esta en `ev.imagen`.
  const [portadaElegida, setPortadaElegida] = useState(null)

  const ev = consulta.datos

  useEffect(() => {
    if (!ev) return
    setForm({
      titulo: ev.titulo ?? '',
      descripcion: ev.descripcion ?? '',
      categoriaEvento: ev.categoria ?? '',
      /// El input `date` sólo entiende el día calendario, no el instante.
      fecha: (ev.fecha ?? '').slice(0, 10),
      horaInicio: ev.horaInicio ?? '',
      duracionMinutos: ev.duracionMinutos ?? '',
      todoElDia: Boolean(ev.todoElDia),
      lugarTexto: ev.lugar?.nombre ?? ev.lugarTexto ?? '',
      direccionTexto: ev.lugar?.direccion ?? ev.direccionTexto ?? '',
      entradaLibre: Boolean(ev.entradaLibre),
      costo: ev.costo ?? '',
      aforo: ev.aforo ?? '',
      requiereInscripcion: Boolean(ev.requiereInscripcion),
      urlInscripcion: ev.urlInscripcion ?? '',
      publico: ev.publico ?? '',
      organizador: ev.organizador ?? '',
      programacion: ev.programacion ?? [],
      destacadoEnPortada: Boolean(ev.destacado),
      enviarAlBoletin: ev.enviarAlBoletin !== false,
      cierreDeVias: {
        aplica: Boolean(ev.avisoCierreDeVias ?? ev.cierreDeVias?.aplica),
        tramo: ev.avisoCierreDeVias?.tramo ?? ev.cierreDeVias?.tramo ?? '',
      },
      imagenPortadaId: ev.imagenPortadaId ?? null,
    })
    setPortadaElegida(null)
    setSucio(false)
  }, [ev])

  const puedeEditar = puede('eventos.escribir')
  const puedePublicar = puede('eventos.publicar')

  const poner = (clave, valor) => {
    setForm((f) => ({ ...f, [clave]: valor }))
    setSucio(true)
  }

  const campo = (clave) => ({
    value: form[clave] ?? '',
    onChange: (e) => poner(clave, e.target.value),
    'aria-invalid': Boolean(guardado.detalles?.[clave]) || undefined,
  })

  const ponerPunto = (i, clave, valor) =>
    setForm((f) => {
      setSucio(true)
      return {
        ...f,
        programacion: f.programacion.map((p, k) => (k === i ? { ...p, [clave]: valor } : p)),
      }
    })

  const anadirPunto = () => {
    setForm((f) => ({ ...f, programacion: [...f.programacion, { hora: '', descripcion: '' }] }))
    setSucio(true)
  }

  const quitarPunto = (i) => {
    setForm((f) => ({ ...f, programacion: f.programacion.filter((_, k) => k !== i) }))
    setSucio(true)
  }

  const guardar = async () => {
    const cuerpo = {
      ...form,
      descripcion: form.descripcion || null,
      duracionMinutos: form.duracionMinutos === '' ? null : Number(form.duracionMinutos),
      costo: form.costo === '' ? null : Number(form.costo),
      aforo: form.aforo === '' ? null : Number(form.aforo),
      urlInscripcion: form.urlInscripcion || null,
      publico: form.publico || null,
      organizador: form.organizador || null,
      direccionTexto: form.direccionTexto || null,
      /// Sin programación es `null`, no una lista vacía: son cosas distintas.
      programacion: form.programacion.length ? form.programacion : null,
      cierreDeVias: form.cierreDeVias.aplica
        ? { aplica: true, tramo: form.cierreDeVias.tramo || null }
        : { aplica: false, tramo: null },
    }

    const respuesta = nuevo ? await guardado.ejecutar(cuerpo) : await guardado.ejecutar(ev.id, cuerpo)
    if (!respuesta) return
    setSucio(false)
    if (nuevo) navegar(`/admin/eventos/${respuesta.id}`, { replace: true })
    else consulta.recargar()
  }

  const cambiarEstado = async (estado) => {
    const respuesta = await publicacion.ejecutar(ev.id, estado)
    if (respuesta) consulta.recargar()
  }

  if (consulta.error) {
    return (
      <div className="pnl">
        <ErrorCarga
          error={consulta.error}
          recargar={consulta.recargar}
          volverA="/admin/eventos"
          textoVolver="Volver a eventos"
        />
      </div>
    )
  }

  if (!nuevo && (consulta.cargando || !ev)) {
    return (
      <div className="pnl" aria-busy="true">
        <Bloque alto={640} radio={18} />
      </div>
    )
  }

  const error = guardado.error ?? publicacion.error

  // La agenda sirve lo publicado, lo cancelado —quien tenía el plan necesita
  // enterarse— y lo programado cuya fecha de publicación ya pasó. Todo lo
  // demás no existe todavía en el portal.
  const enElPortal =
    !nuevo &&
    (ev.estado === 'PUBLICADO' ||
      ev.estado === 'CANCELADO' ||
      (ev.estado === 'PROGRAMADO' && ev.publicarEl && new Date(ev.publicarEl) <= new Date()))

  /// Lo recién elegido manda sobre lo que trajo la consulta, que aún no lo sabe.
  const portada =
    portadaElegida?.id === form.imagenPortadaId
      ? portadaElegida
      : ev?.imagenPortadaId === form.imagenPortadaId
        ? ev.imagen
        : null

  const elegirPortada = (medios) => {
    const elegida = medios[0]
    if (elegida) {
      setPortadaElegida(elegida)
      poner('imagenPortadaId', elegida.id)
    }
    setEligiendoPortada(false)
  }

  return (
    <div className="pnl">
      <div className="pnl__head">
        <div>
          <Link to="/admin/eventos" className="link-more" style={{ paddingBottom: 8 }}>
            <Icon name="chevronLeft" size={16} stroke={2} /> Volver a eventos
          </Link>
          <h1 className="pnl__titulo">{nuevo ? 'Nuevo evento' : ev.titulo}</h1>
          <p className="pnl__bajada">
            {nuevo
              ? 'Añade un evento a la agenda cultural.'
              : enElPortal
                ? `Publicado en /agenda/${ev.slug}`
                : `Todavía sin publicar · irá a /agenda/${ev.slug}`}
          </p>
        </div>
        <div className="pnl__acciones">
          {!nuevo ? (
            enElPortal ? (
              <Link to={`/agenda/${ev.slug}`} className="btn btn--ghost btn--sm">
                <Icon name="eye" size={16} stroke={1.6} />
                Ver en el portal
              </Link>
            ) : (
              <span
                className="btn btn--ghost btn--sm is-inerte"
                aria-disabled="true"
                title="El evento todavía no está publicado, así que no existe en la agenda"
              >
                <Icon name="info" size={16} stroke={1.6} />
                Sin publicar
              </span>
            )
          ) : null}
          <button
            type="button"
            className="btn btn--green btn--sm"
            onClick={guardar}
            disabled={!puedeEditar || guardado.enCurso || (!nuevo && !sucio)}
          >
            {guardado.enCurso ? <Girador /> : null}
            {guardado.enCurso ? 'Guardando…' : nuevo ? 'Crear evento' : sucio ? 'Guardar cambios' : 'Sin cambios'}
          </button>
        </div>
      </div>

      {error ? (
        <div className="pnl__aviso" role="alert">
          <Icon name="alert" size={17} stroke={1.7} />
          <span>
            {error.message}
            {/* Al rechazar la publicación el servidor manda qué falta; sin
                esta lista el aviso obliga a adivinar. */}
            {error.detalles?.prepublicacion?.length ? (
              <ul className="avisoError__lista">
                {error.detalles.prepublicacion.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            ) : null}
          </span>
        </div>
      ) : null}

      <form className="editor" onSubmit={(e) => e.preventDefault()}>
        <fieldset className="stack" style={{ gap: 24, border: 0, padding: 0 }} disabled={!puedeEditar}>
          <div className="panel">
            <div className="panel__head">
              <h2 className="panel__titulo">Contenido</h2>
            </div>
            <div className="panel__cuerpo editor__campos">
              <Campo etiqueta="Nombre del evento" error={guardado.detalles?.titulo}>
                <input type="text" {...campo('titulo')} />
              </Campo>
              <div className="grid grid--2" style={{ gap: 20 }}>
                <Campo etiqueta="Categoría" error={guardado.detalles?.categoriaEvento}>
                  <Desplegable
                    aria="Categoría del evento"
                    valor={form.categoriaEvento}
                    opciones={CATEGORIAS.map((c) => ({ valor: c.valor, texto: c.texto }))}
                    alCambiar={(v) => poner('categoriaEvento', v)}
                  />
                </Campo>
                <Campo etiqueta="Aforo" nota="Vacío: sin límite." error={guardado.detalles?.aforo}>
                  <input type="number" min={0} {...campo('aforo')} />
                </Campo>
              </div>
              <Campo etiqueta="Descripción" error={guardado.detalles?.descripcion}>
                <textarea {...campo('descripcion')} />
              </Campo>
              <div className="grid grid--2" style={{ gap: 20 }}>
                <Campo etiqueta="Público" error={guardado.detalles?.publico}>
                  <input type="text" placeholder="Todo público" {...campo('publico')} />
                </Campo>
                <Campo etiqueta="Organiza" error={guardado.detalles?.organizador}>
                  <input type="text" {...campo('organizador')} />
                </Campo>
              </div>
            </div>
          </div>

          <div className="panel">
            <div className="panel__head">
              <h2 className="panel__titulo">Cuándo y dónde</h2>
            </div>
            <div className="panel__cuerpo editor__campos">
              <div className="grid grid--3" style={{ gap: 20 }}>
                <Campo etiqueta="Fecha" error={guardado.detalles?.fecha}>
                  <CampoFecha
                    aria="Fecha del evento"
                    valor={form.fecha}
                    alCambiar={(v) => poner('fecha', v)}
                  />
                </Campo>
                <Campo etiqueta="Hora de inicio" error={guardado.detalles?.horaInicio}>
                  <CampoHora
                    aria="Hora de inicio"
                    compacto={false}
                    valor={form.horaInicio}
                    bloqueado={form.todoElDia}
                    alCambiar={(v) => poner('horaInicio', v)}
                  />
                </Campo>
                <Campo
                  etiqueta="Duración (minutos)"
                  error={guardado.detalles?.duracionMinutos}
                >
                  <input type="number" min={0} disabled={form.todoElDia} {...campo('duracionMinutos')} />
                </Campo>
              </div>

              <div className="ajuste">
                <span className="filaDato__titulo">Dura todo el día</span>
                <button
                  type="button"
                  className={`interruptor ${form.todoElDia ? 'is-on' : ''}`}
                  aria-pressed={form.todoElDia}
                  aria-label="Dura todo el día"
                  onClick={() => poner('todoElDia', !form.todoElDia)}
                />
              </div>

              <Campo etiqueta="Lugar" error={guardado.detalles?.lugarTexto}>
                <input type="text" {...campo('lugarTexto')} />
              </Campo>
              <Campo etiqueta="Dirección" error={guardado.detalles?.direccionTexto}>
                <input type="text" {...campo('direccionTexto')} />
              </Campo>
            </div>
          </div>

          {/* Cierre de vías: lo que se marque aquí sale del portal. */}
          <div className="panel">
            <div className="panel__head">
              <h2 className="panel__titulo">Cierre de vías</h2>
            </div>
            <div className="panel__cuerpo editor__campos">
              <div className="ajuste">
                <span>
                  <span className="filaDato__titulo">El evento cierra vías</span>
                  <span className="filaDato__texto">
                    Al publicar, la Secretaría de Movilidad recibe un aviso automático.
                  </span>
                </span>
                <button
                  type="button"
                  className={`interruptor ${form.cierreDeVias.aplica ? 'is-on' : ''}`}
                  aria-pressed={form.cierreDeVias.aplica}
                  aria-label="El evento cierra vías"
                  onClick={() =>
                    poner('cierreDeVias', {
                      ...form.cierreDeVias,
                      aplica: !form.cierreDeVias.aplica,
                    })
                  }
                />
              </div>
              {form.cierreDeVias.aplica ? (
                <Campo etiqueta="Tramo afectado" error={guardado.detalles?.cierreDeVias}>
                  <input
                    type="text"
                    value={form.cierreDeVias.tramo}
                    onChange={(e) =>
                      poner('cierreDeVias', { ...form.cierreDeVias, tramo: e.target.value })
                    }
                    placeholder="Calle 51 entre carreras 48 y 54"
                  />
                </Campo>
              ) : null}
            </div>
          </div>

          <div className="panel">
            <div className="panel__head">
              <h2 className="panel__titulo">Programación</h2>
              <button type="button" className="btn btn--ghost btn--sm" onClick={anadirPunto}>
                <Icon name="plus" size={16} stroke={2} />
                Añadir bloque
              </button>
            </div>
            <div className="panel__cuerpo editor__campos">
              {form.programacion.length ? (
                form.programacion.map((p, i) => (
                  <div
                    className="grid"
                    key={i}
                    style={{ gridTemplateColumns: '140px 1fr auto', gap: 12 }}
                  >
                    <CampoHora
                      aria={`Hora del bloque ${i + 1}`}
                      valor={p.hora ?? ''}
                      alCambiar={(v) => ponerPunto(i, 'hora', v)}
                    />
                    <input
                      className="campoRapido"
                      type="text"
                      value={p.descripcion ?? ''}
                      onChange={(e) => ponerPunto(i, 'descripcion', e.target.value)}
                      placeholder="Qué ocurre"
                    />
                    <button
                      type="button"
                      className="iconoBtn iconoBtn--peligro"
                      aria-label="Quitar bloque"
                      onClick={() => quitarPunto(i)}
                    >
                      <Icon name="close" size={16} stroke={2} />
                    </button>
                  </div>
                ))
              ) : (
                <p className="t-small">Sin programación por horas. La ficha mostrará sólo la hora de inicio.</p>
              )}
            </div>
          </div>
        </fieldset>

        <aside className="stack" style={{ gap: 24 }}>
          {!nuevo && ev.prepublicacion ? (
            <Prepublicacion lista={ev.prepublicacion} estado={ev.estado} sucio={sucio} />
          ) : null}

          <div className="panel">
            <div className="panel__head">
              <h2 className="panel__titulo">Publicación</h2>
            </div>
            <div className="panel__cuerpo editor__campos">
              {nuevo ? (
                <p className="t-small">El evento nace en borrador.</p>
              ) : (
                <label className="campo">
                  <span className="campo__label">Estado</span>
                  <Desplegable
                    aria="Estado del evento"
                    valor={ev.estado}
                    opciones={ESTADOS_EVENTO.map((e) => ({ valor: e.valor, texto: e.texto }))}
                    alCambiar={cambiarEstado}
                    bloqueado={!puedePublicar || publicacion.enCurso}
                  />
                  {!puedePublicar ? (
                    <span className="campo__nota">Tu rol no permite publicar ni cancelar eventos.</span>
                  ) : null}
                </label>
              )}
            </div>
          </div>

          {!nuevo ? (
            <div className="panel">
              <div className="panel__head">
                <h2 className="panel__titulo">Portada</h2>
              </div>
              <div className="panel__cuerpo">
                {form.imagenPortadaId ? (
                  <div className="medio" style={{ height: 180 }}>
                    <ImageSlot
                      src={api.archivo(portada?.miniatura ?? portada?.url)}
                      alt={portada?.alt}
                      placeholder={`Foto: ${form.titulo}`}
                    />
                    <div className="medio__acciones">
                      <button
                        type="button"
                        className="iconoBtn"
                        title="Quitar la portada"
                        aria-label="Quitar la portada"
                        onClick={() => poner('imagenPortadaId', null)}
                        disabled={!puedeEditar}
                      >
                        <Icon name="trash" size={15} stroke={1.7} />
                      </button>
                    </div>
                  </div>
                ) : (
                  /* Publicar exige portada, así que decirlo aquí ahorra el
                     viaje de intentarlo y que el servidor lo rechace. */
                  <p className="t-small">
                    Sin portada el evento no se puede publicar: es la imagen con la que sale en la
                    agenda y al compartirlo.
                  </p>
                )}
                <div className="pnl__acciones" style={{ marginTop: 14, justifyContent: 'flex-start' }}>
                  <button
                    type="button"
                    className="btn btn--ghost btn--sm"
                    onClick={() => setEligiendoPortada(true)}
                    disabled={!puedeEditar}
                  >
                    <Icon name="image" size={16} stroke={1.7} />
                    {form.imagenPortadaId ? 'Cambiar' : 'Elegir portada'}
                  </button>
                  <Link to="/admin/multimedia" className="btn btn--ghost btn--sm">
                    Multimedia
                  </Link>
                </div>
              </div>
            </div>
          ) : null}

          <div className="panel">
            <div className="panel__head">
              <h2 className="panel__titulo">Difusión</h2>
            </div>
            <div className="panel__cuerpo">
              <Interruptor
                etiqueta="Destacar como evento del mes"
                activo={form.destacadoEnPortada}
                onCambio={() => poner('destacadoEnPortada', !form.destacadoEnPortada)}
                bloqueado={!puedeEditar}
              />
              <Interruptor
                etiqueta="Incluir en el boletín del lunes"
                activo={form.enviarAlBoletin}
                onCambio={() => poner('enviarAlBoletin', !form.enviarAlBoletin)}
                bloqueado={!puedeEditar}
              />
              <Interruptor
                etiqueta="Entrada libre"
                activo={form.entradaLibre}
                onCambio={() => poner('entradaLibre', !form.entradaLibre)}
                bloqueado={!puedeEditar}
              />
              <Interruptor
                etiqueta="Requiere inscripción"
                activo={form.requiereInscripcion}
                onCambio={() => poner('requiereInscripcion', !form.requiereInscripcion)}
                bloqueado={!puedeEditar}
              />
            </div>
          </div>
        </aside>
      </form>

      {eligiendoPortada ? (
        <SelectorDeFotos
          unaSola
          carpeta="eventos"
          titulo="Elegir la portada del evento"
          yaElegidas={form.imagenPortadaId ? [form.imagenPortadaId] : []}
          cerrar={() => setEligiendoPortada(false)}
          alElegir={elegirPortada}
        />
      ) : null}
    </div>
  )
}

/**
 * Lista de verificación previa a publicar.
 *
 * El servidor separa lo que impide publicar de lo que sólo mejora el evento, y
 * la vista respeta esa separación: mezclar ambas cosas haría que un aforo sin
 * declarar pareciera tan grave como un evento sin fecha.
 */
function Prepublicacion({ lista, estado, sucio }) {
  const publicado = estado === 'PUBLICADO'

  return (
    <div className="panel">
      <div className="panel__head">
        <h2 className="panel__titulo">Antes de publicar</h2>
        <span className={`badge badge--${lista.listo ? 'verde' : 'amarillo'}`}>
          {lista.listo ? 'Listo' : `Faltan ${lista.bloqueantes.length}`}
        </span>
      </div>
      <div className="panel__cuerpo">
        <p className="t-small" style={{ fontSize: 13, marginBottom: 16 }}>
          {publicado ? 'El evento ya está publicado.' : lista.texto}
          {sucio ? ' Esta lista se calcula sobre lo guardado, no sobre lo que tienes en pantalla.' : ''}
        </p>

        {lista.bloqueantes.length ? (
          <div className="ranking" style={{ marginBottom: lista.recomendaciones.length ? 18 : 0 }}>
            {lista.bloqueantes.map((b) => (
              <div className="ranking__fila" key={b.clave} style={{ gridTemplateColumns: 'auto 1fr' }}>
                <Icon name="alert" size={17} stroke={1.8} style={{ color: '#b42318' }} />
                <span className="t-small">{b.texto}</span>
              </div>
            ))}
          </div>
        ) : null}

        {lista.recomendaciones.length ? (
          <>
            <p className="kpi__label" style={{ marginBottom: 6 }}>
              No impide publicar
            </p>
            <div className="ranking">
              {lista.recomendaciones.map((r) => (
                <div
                  className="ranking__fila"
                  key={r.clave}
                  style={{ gridTemplateColumns: 'auto 1fr' }}
                >
                  <Icon name="info" size={17} stroke={1.7} style={{ color: 'var(--muted)' }} />
                  <span className="t-small">{r.texto}</span>
                </div>
              ))}
            </div>
          </>
        ) : null}

        {lista.avisoCierreDeVias ? (
          <p className="pnl__aviso" role="status" style={{ marginTop: 16 }}>
            <Icon name="alert" size={17} stroke={1.7} />
            {lista.avisoCierreDeVias}
          </p>
        ) : null}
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

function Interruptor({ etiqueta, activo, onCambio, bloqueado }) {
  return (
    <div className="ajuste">
      <span className="filaDato__titulo">{etiqueta}</span>
      <button
        type="button"
        className={`interruptor ${activo ? 'is-on' : ''}`}
        aria-pressed={activo}
        aria-label={etiqueta}
        onClick={onCambio}
        disabled={bloqueado}
      />
    </div>
  )
}
