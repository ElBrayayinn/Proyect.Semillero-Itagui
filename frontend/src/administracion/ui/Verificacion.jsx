import { useCallback, useEffect, useState } from 'react'
import { Link, useParams, useNavigate } from 'react-router-dom'

import ImageSlot from '@/compartido/ui/ImageSlot.jsx'
import Icon from '@/compartido/ui/Icon.jsx'
import Casilla from '@/compartido/ui/Casilla.jsx'
import CampoFecha from '@/compartido/ui/CampoFecha.jsx'
import api from '@/compartido/datos/api.js'
import useConsulta from '@/compartido/datos/useConsulta.js'
import useAccion from '@/compartido/datos/useAccion.js'
import { Bloque, Girador } from '@/estados/ui/Esqueleto.jsx'
import ErrorCarga from '@/estados/ui/ErrorCarga.jsx'
import useSesion from '../datos/SesionContexto.jsx'
import {
  detalleSolicitud,
  guardarVerificacion,
  agendarVisita,
  aprobarSolicitud,
  rechazarSolicitud,
  pedirCorreccion,
  tonoDeSolicitud,
} from '../datos/panel.js'
import '../estilos/panel.css'

/**
 * Rótulos de la lista de verificación. Las claves son las que valida el
 * servidor (`CAMPOS_VERIFICACION`); el texto es de la vista, porque describe
 * lo que hay que comprobar y no forma parte del contrato.
 */
const CHEQUEOS = [
  { clave: 'direccionEnMunicipio', texto: 'La dirección está dentro del municipio' },
  { clave: 'camaraComercio', texto: 'Cámara de comercio vigente' },
  { clave: 'autorizacionImagenes', texto: 'Autorización de uso de imágenes' },
  { clave: 'visitaRealizada', texto: 'Visita de verificación realizada' },
  { clave: 'horarioConfirmado', texto: 'Horario confirmado con el solicitante' },
]

/** Estados en los que la solicitud todavía admite decisiones. */
const ABIERTOS = ['NUEVA', 'EN_VERIFICACION', 'CORRECCION_SOLICITADA']

/**
 * 29 Verificación — detalle de una solicitud y su decisión.
 *
 * Aprobar no publica: crea la ficha en borrador para que alguien la complete.
 * Rechazar y pedir corrección exigen un texto porque ese texto es literalmente
 * el que recibe el solicitante por correo.
 */
export default function Verificacion() {
  const { id } = useParams()
  const navegar = useNavigate()
  const { puede } = useSesion()

  const consulta = useConsulta(
    useCallback((senal) => detalleSolicitud(id, senal), [id]),
    [id],
  )

  const sol = consulta.datos

  const [lista, setLista] = useState({})
  const [nota, setNota] = useState('')
  const [visita, setVisita] = useState('')
  const [motivo, setMotivo] = useState('')
  /// Qué decisión con texto está desplegada: 'rechazo' | 'correccion' | null.
  const [decision, setDecision] = useState(null)

  useEffect(() => {
    if (!sol) return
    setLista(sol.listaVerificacion ?? {})
    setNota(sol.notaVerificacion ?? '')
    setVisita(sol.fechaVisitaAgendada ? sol.fechaVisitaAgendada.slice(0, 10) : '')
  }, [sol])

  const verificacion = useAccion(guardarVerificacion)
  const agenda = useAccion(agendarVisita)
  const aprobacion = useAccion(aprobarSolicitud)
  const rechazo = useAccion(rechazarSolicitud)
  const correccion = useAccion(pedirCorreccion)

  const puedeVerificar = puede('solicitudes.verificar')
  const puedeDecidir = puede('solicitudes.aprobar')

  if (consulta.error) {
    return (
      <div className="pnl">
        <ErrorCarga
          error={consulta.error}
          recargar={consulta.recargar}
          volverA="/admin/solicitudes"
          textoVolver="Volver a solicitudes"
        />
      </div>
    )
  }

  if (consulta.cargando || !sol) {
    return (
      <div className="pnl" aria-busy="true">
        <Bloque alto={640} radio={18} />
      </div>
    )
  }

  const abierta = ABIERTOS.includes(sol.estado)
  const error = verificacion.error ?? agenda.error ?? aprobacion.error ?? rechazo.error ?? correccion.error

  const alternar = (clave) => setLista((l) => ({ ...l, [clave]: !l[clave] }))

  const guardarLista = async () => {
    if (await verificacion.ejecutar(sol.id, lista, nota || undefined)) consulta.recargar()
  }

  const guardarVisita = async () => {
    if (await agenda.ejecutar(sol.id, visita)) consulta.recargar()
  }

  const aprobar = async () => {
    const respuesta = await aprobacion.ejecutar(sol.id)
    /// La ficha nace en borrador: lo útil es caer directamente en su editor.
    if (respuesta?.sitioCreado) navegar(`/admin/sitios/${respuesta.sitioCreado.id}`)
    else if (respuesta) consulta.recargar()
  }

  const decidirConTexto = async () => {
    const accion = decision === 'rechazo' ? rechazo : correccion
    if (!(await accion.ejecutar(sol.id, motivo))) return
    setMotivo('')
    setDecision(null)
    consulta.recargar()
  }

  const enCurso =
    verificacion.enCurso || agenda.enCurso || aprobacion.enCurso || rechazo.enCurso || correccion.enCurso

  return (
    <div className="pnl">
      <div className="pnl__head">
        <div>
          <Link to="/admin/solicitudes" className="link-more" style={{ paddingBottom: 8 }}>
            <Icon name="chevronLeft" size={16} stroke={2} /> Volver a solicitudes
          </Link>
          <h1 className="pnl__titulo">{sol.nombreSitio}</h1>
          <p className="pnl__bajada">
            Radicado {sol.radicado} · {sol.categoria?.nombre} · recibido el{' '}
            {fecha(sol.fechaRadicacion)}
          </p>
        </div>
        <div className="pnl__acciones">
          {abierta && puedeDecidir ? (
            <>
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={() => setDecision(decision === 'correccion' ? null : 'correccion')}
                disabled={enCurso}
              >
                Pedir corrección
              </button>
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                style={{ color: '#b42318' }}
                onClick={() => setDecision(decision === 'rechazo' ? null : 'rechazo')}
                disabled={enCurso}
              >
                Rechazar
              </button>
              <button
                type="button"
                className="btn btn--green btn--sm"
                onClick={aprobar}
                disabled={enCurso}
              >
                {aprobacion.enCurso ? <Girador /> : <Icon name="check" size={16} stroke={2.4} />}
                Aprobar y crear ficha
              </button>
            </>
          ) : (
            <span className={`badge badge--${tonoDeSolicitud(sol.estado)}`}>{sol.estadoTexto}</span>
          )}
        </div>
      </div>

      {error ? (
        <p className="pnl__aviso" role="alert">
          <Icon name="alert" size={17} stroke={1.7} />
          {error.message}
        </p>
      ) : null}

      {decision ? (
        <div className="panel" style={{ marginBottom: 24 }}>
          <div className="panel__head">
            <h2 className="panel__titulo">
              {decision === 'rechazo' ? 'Motivo del rechazo' : 'Qué debe corregir'}
            </h2>
          </div>
          <div className="panel__cuerpo">
            <label className="campo">
              <textarea
                value={motivo}
                onChange={(e) => setMotivo(e.target.value)}
                style={{ minHeight: 110 }}
                placeholder="Este texto se le envía tal cual al solicitante por correo."
              />
              <span className="campo__nota">
                {(decision === 'rechazo' ? rechazo : correccion).detalles?.motivo ??
                  (decision === 'rechazo' ? rechazo : correccion).detalles?.observacion ??
                  'Al menos quince caracteres.'}
              </span>
            </label>
            <div className="pnl__acciones" style={{ marginTop: 14 }}>
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={() => setDecision(null)}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="btn btn--green btn--sm"
                onClick={decidirConTexto}
                disabled={enCurso || motivo.trim().length < 15}
              >
                {enCurso ? <Girador /> : null}
                {decision === 'rechazo' ? 'Rechazar solicitud' : 'Enviar corrección'}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      <div className="editor">
        <div className="stack" style={{ gap: 24 }}>
          <div className="panel">
            <div className="panel__head">
              <h2 className="panel__titulo">Lo que envió el solicitante</h2>
              {sol.plazo ? (
                <span
                  className={`badge badge--${sol.plazo.vencido || sol.plazo.venceHoy ? 'rojo' : 'amarillo'}`}
                >
                  {sol.plazo.etiqueta}
                </span>
              ) : null}
            </div>
            <div className="panel__cuerpo">
              <p className="t-body" style={{ color: 'var(--ink)', marginBottom: 24 }}>
                {sol.entradilla}
              </p>

              <div className="grid grid--2" style={{ gap: 20 }}>
                <Campo label="Solicitante" valor={sol.solicitante} />
                <Campo label="Rol" valor={sol.solicitanteRol} />
                <Campo label="Documento" valor={sol.solicitanteDocumento} />
                <Campo label="Correo" valor={sol.correo} />
                <Campo label="Teléfono" valor={sol.telefono} />
                <Campo label="Dirección" valor={sol.direccion} />
                <Campo label="Comuna" valor={sol.comuna} />
                <Campo label="Horario declarado" valor={sol.horarioTexto} />
                <Campo label="RNT" valor={sol.rnt} vacio="No aplica" />
                <Campo label="Sitio web o red" valor={sol.sitioWebORed} />
              </div>
            </div>
          </div>

          <div className="panel">
            <div className="panel__head">
              <h2 className="panel__titulo">Fotografías adjuntas</h2>
              <span className="t-small">{sol.fotos.length} archivos</span>
            </div>
            <div className="panel__cuerpo">
              {sol.fotos.length ? (
                <div className="medios" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
                  {sol.fotos.map((f) => (
                    <a
                      className="medio"
                      key={f.id}
                      href={api.archivo(f.url)}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <ImageSlot src={api.archivo(f.miniatura ?? f.url)} placeholder={f.nombreArchivo} />
                      <span className="medio__pie">{f.nombreArchivo}</span>
                    </a>
                  ))}
                </div>
              ) : (
                <p className="t-small">La solicitud llegó sin fotografías.</p>
              )}
            </div>
          </div>

          <div className="panel">
            <div className="panel__head">
              <h2 className="panel__titulo">Documentos</h2>
            </div>
            <div className="panel__cuerpo">
              <div className="ranking">
                <Documento etiqueta="Cámara de comercio" archivo={sol.documentos?.camaraComercio} />
                <Documento
                  etiqueta="Autorización de imágenes"
                  archivo={sol.documentos?.autorizacionImagenes}
                />
              </div>
            </div>
          </div>

          {sol.sitioCreado ? (
            <div className="panel">
              <div className="panel__head">
                <h2 className="panel__titulo">Ficha creada</h2>
              </div>
              <div className="panel__cuerpo">
                <p className="t-small" style={{ marginBottom: 14 }}>
                  Esta solicitud ya generó la ficha «{sol.sitioCreado.nombre}» en estado{' '}
                  {sol.sitioCreado.estado.toLowerCase()}.
                </p>
                <Link to={`/admin/sitios/${sol.sitioCreado.id}`} className="btn btn--ghost btn--sm">
                  Abrir la ficha
                </Link>
              </div>
            </div>
          ) : null}

          {sol.motivoRechazo ? (
            <div className="panel">
              <div className="panel__head">
                <h2 className="panel__titulo">Motivo del rechazo</h2>
              </div>
              <div className="panel__cuerpo">
                <p className="t-body" style={{ color: 'var(--ink)' }}>{sol.motivoRechazo}</p>
              </div>
            </div>
          ) : null}
        </div>

        <aside className="stack" style={{ gap: 24 }}>
          <div className="panel">
            <div className="panel__head">
              <h2 className="panel__titulo">Lista de verificación</h2>
            </div>
            <div className="panel__cuerpo">
              {CHEQUEOS.map((c) => (
                <div key={c.clave} style={{ padding: '12px 0' }}>
                  <Casilla
                    marcada={Boolean(lista[c.clave])}
                    alCambiar={() => alternar(c.clave)}
                    bloqueada={!puedeVerificar || !abierta}
                    etiqueta={c.texto}
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="panel">
            <div className="panel__head">
              <h2 className="panel__titulo">Nota interna</h2>
            </div>
            <div className="panel__cuerpo">
              <label className="campo">
                <textarea
                  value={nota}
                  onChange={(e) => setNota(e.target.value)}
                  disabled={!puedeVerificar || !abierta}
                  placeholder="Queda visible solo para el equipo de la Secretaría."
                  style={{ minHeight: 120 }}
                />
              </label>
              <button
                type="button"
                className="btn btn--ghost btn--block btn--sm"
                style={{ marginTop: 12 }}
                onClick={guardarLista}
                disabled={!puedeVerificar || !abierta || enCurso}
              >
                {verificacion.enCurso ? <Girador /> : null}
                Guardar verificación
              </button>
            </div>
          </div>

          <div className="panel">
            <div className="panel__head">
              <h2 className="panel__titulo">Visita en campo</h2>
            </div>
            <div className="panel__cuerpo">
              <label className="campo">
                <span className="campo__label">Fecha agendada</span>
                <CampoFecha
                  aria="Fecha de la visita"
                  valor={visita}
                  alCambiar={setVisita}
                  bloqueado={!puedeVerificar || !abierta}
                />
                {agenda.detalles?.fecha ? (
                  <span className="campo__error">{agenda.detalles.fecha}</span>
                ) : null}
              </label>
              <button
                type="button"
                className="btn btn--ghost btn--block btn--sm"
                style={{ marginTop: 12 }}
                onClick={guardarVisita}
                disabled={!puedeVerificar || !abierta || !visita || enCurso}
              >
                {agenda.enCurso ? <Girador /> : null}
                Agendar visita
              </button>
            </div>
          </div>

          <div className="panel">
            <div className="panel__head">
              <h2 className="panel__titulo">Asignación</h2>
            </div>
            <div className="panel__cuerpo">
              <p className="t-small">
                {sol.asignadoA
                  ? `${sol.asignadoA.nombreCompleto} · ${sol.asignadoA.correo}`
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

function Campo({ label, valor, vacio = 'No aportado' }) {
  return (
    <div>
      <p className="kpi__label" style={{ marginBottom: 4 }}>
        {label}
      </p>
      <p className="tabla__principal" style={{ margin: 0 }}>
        {valor || vacio}
      </p>
    </div>
  )
}

function Documento({ etiqueta, archivo }) {
  return (
    <div className="ranking__fila" style={{ gridTemplateColumns: 'auto 1fr auto' }}>
      <Icon name="file" size={18} stroke={1.6} style={{ color: 'var(--blue)' }} />
      <span className="tabla__principal">
        {etiqueta}
        <span className="tabla__nota">{archivo?.nombreArchivo ?? 'No adjuntado'}</span>
      </span>
      {archivo ? (
        <a
          href={api.archivo(archivo.url)}
          target="_blank"
          rel="noreferrer"
          className="iconoBtn"
          aria-label={`Descargar ${etiqueta}`}
        >
          <Icon name="download" size={16} stroke={1.7} />
        </a>
      ) : null}
    </div>
  )
}
