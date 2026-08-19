import { useCallback, useState } from 'react'

import Icon from '@/compartido/ui/Icon.jsx'
import Desplegable from '@/compartido/ui/Desplegable.jsx'
import useConsulta from '@/compartido/datos/useConsulta.js'
import useAccion from '@/compartido/datos/useAccion.js'
import useDebounce from '@/compartido/datos/useDebounce.js'
import { EsqueletoTabla, Girador, Pildora } from '@/estados/ui/Esqueleto.jsx'
import ErrorCarga from '@/estados/ui/ErrorCarga.jsx'
import {
  listarUsuarios,
  invitarUsuario,
  actualizarUsuario,
  cambiarActivoUsuario,
  reinvitarUsuario,
  ROLES,
} from '../datos/panel.js'
import '../estilos/panel.css'
import '@/navegacion/estilos/layout-admin.css'

const TODOS = { valor: 'todos', texto: 'Todos' }

const ESTADO = {
  ACTIVO: { clase: 'badge--verde', texto: 'Activa' },
  SIN_ESTRENAR: { clase: 'badge--amarillo', texto: 'Sin estrenar' },
  INVITADO: { clase: 'badge--azul', texto: 'Invitación enviada' },
  INVITACION_VENCIDA: { clase: 'badge--rojo', texto: 'Invitación vencida' },
  INACTIVO: { clase: 'badge--gris', texto: 'Inactiva' },
}

/**
 * 35 Usuarios y roles.
 *
 * Aquí no se crean contraseñas. Dar de alta envía una invitación al correo
 * institucional y es la persona quien elige la suya: una contraseña que un
 * tercero conoce deja de servir para saber quién hizo cada cosa, y la bitácora
 * de auditoría depende justo de eso.
 */
export default function Usuarios() {
  const [texto, setTexto] = useState('')
  const q = useDebounce(texto)
  const [rol, setRol] = useState(TODOS.valor)
  const [invitando, setInvitando] = useState(false)
  const [editando, setEditando] = useState(null)

  const consulta = useConsulta(
    useCallback(
      (senal) => listarUsuarios({ q, rol: rol === TODOS.valor ? undefined : rol, limite: 50 }, senal),
      [q, rol],
    ),
    [q, rol],
  )

  const alta = useAccion(invitarUsuario)
  const edicion = useAccion(actualizarUsuario)
  const activacion = useAccion(cambiarActivoUsuario)
  const reinvitacion = useAccion(reinvitarUsuario)

  const filas = consulta.datos?.datos ?? []
  const conteos = consulta.datos?.conteos ?? {}
  const total = consulta.datos?.paginacion?.total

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

  const error = alta.error ?? edicion.error ?? activacion.error ?? reinvitacion.error
  const aviso = reinvitacion.resultado?.mensaje ?? alta.resultado?.mensaje

  const alternarActivo = async (u) => {
    if (await activacion.ejecutar(u.id, !u.activo)) consulta.recargar()
  }

  const reinvitar = async (u) => {
    await reinvitacion.ejecutar(u.id)
    consulta.recargar()
  }

  return (
    <div className="pnl">
      <div className="pnl__head">
        <div>
          <h1 className="pnl__titulo">Usuarios y roles</h1>
          <p className="pnl__bajada">
            {total != null ? `${total} cuentas` : 'Cargando las cuentas'} del panel. Cada acceso y
            cada cambio quedan registrados en la bitácora de auditoría.
          </p>
        </div>
        <div className="pnl__acciones">
          <button
            type="button"
            className="btn btn--green btn--sm"
            onClick={() => setInvitando(!invitando)}
          >
            <Icon name="plus" size={16} stroke={2} />
            Invitar usuario
          </button>
        </div>
      </div>

      {error ? (
        <p className="pnl__aviso" role="alert">
          <Icon name="alert" size={17} stroke={1.7} />
          {error.message}
        </p>
      ) : aviso ? (
        <p className="pnl__aviso" role="status">
          <Icon name="checkCircle" size={17} stroke={1.7} />
          {aviso}
        </p>
      ) : null}

      {invitando ? (
        <Invitacion
          alta={alta}
          cerrar={() => setInvitando(false)}
          alInvitar={() => {
            setInvitando(false)
            consulta.recargar()
          }}
        />
      ) : null}

      <div className="toolbar">
        <div className="toolbar__buscar">
          <Icon name="search" size={18} style={{ color: 'var(--muted)', flex: '0 0 auto' }} />
          <input
            type="search"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            placeholder="Buscar por nombre o correo…"
            aria-label="Buscar usuario"
          />
          <Pildora texto="Buscando…" visible={consulta.refrescando} />
        </div>
        <div className="chips">
          {[TODOS, ...ROLES].map((r) => (
            <button
              key={r.valor}
              type="button"
              className={`chip chip--plano ${rol === r.valor ? 'is-activo' : ''}`}
              aria-pressed={rol === r.valor}
              onClick={() => setRol(r.valor)}
            >
              {r.texto}
              {conteos[r.valor] ? ` · ${conteos[r.valor]}` : ''}
            </button>
          ))}
        </div>
      </div>

      <div className="pnl__dos">
        <div className="panel" aria-busy={consulta.cargando}>
          <div className="panel__head">
            <h2 className="panel__titulo">Cuentas</h2>
          </div>
          {consulta.cargando ? (
            <div className="panel__cuerpo">
              <EsqueletoTabla filas={5} columnas={5} />
            </div>
          ) : (
            <div className="tablaWrap">
              <table className="tabla">
                <thead>
                  <tr>
                    <th>Usuario</th>
                    <th>Rol</th>
                    <th>Último acceso</th>
                    <th>Estado</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {filas.map((u) => {
                    const marca = ESTADO[u.estado] ?? ESTADO.INACTIVO
                    return (
                      <tr key={u.id}>
                        <td>
                          <span className="row" style={{ gap: 12 }}>
                            <span className="adminNav__avatar" style={{ background: 'var(--blue)' }}>
                              {iniciales(u.nombreCompleto)}
                            </span>
                            <span>
                              <span className="tabla__principal">{u.nombreCompleto}</span>
                              <span className="tabla__nota">{u.correo}</span>
                            </span>
                          </span>
                        </td>
                        <td className="t-small">
                          {editando === u.id ? (
                            <Desplegable
                              compacto
                              aria={`Rol de ${u.nombreCompleto}`}
                              valor={u.rol}
                              opciones={ROLES.map((r) => ({ valor: r.valor, texto: r.texto }))}
                              alCambiar={async (rol) => {
                                if (await edicion.ejecutar(u.id, { rol })) {
                                  setEditando(null)
                                  consulta.recargar()
                                }
                              }}
                            />
                          ) : (
                            <>
                              {u.rolTexto}
                              <span className="tabla__nota">{u.dependencia}</span>
                            </>
                          )}
                        </td>
                        <td className="t-small">
                          {u.ultimoAcceso ? cuando(u.ultimoAcceso) : 'Nunca ha entrado'}
                        </td>
                        <td>
                          <span className={`badge ${marca.clase}`}>{marca.texto}</span>
                        </td>
                        <td className="tabla__acciones">
                          {u.estado === 'SIN_ESTRENAR' || u.estado === 'INVITACION_VENCIDA' ? (
                            <button
                              type="button"
                              className="iconoBtn"
                              aria-label={`Reenviar la invitación a ${u.nombreCompleto}`}
                              title="Reenviar invitación"
                              onClick={() => reinvitar(u)}
                              disabled={reinvitacion.enCurso}
                            >
                              <Icon name="mail" size={16} stroke={1.6} />
                            </button>
                          ) : null}
                          <button
                            type="button"
                            className="iconoBtn"
                            aria-label={`Cambiar el rol de ${u.nombreCompleto}`}
                            title="Cambiar rol"
                            onClick={() => setEditando(editando === u.id ? null : u.id)}
                          >
                            <Icon name="edit" size={16} stroke={1.6} />
                          </button>
                          <button
                            type="button"
                            className="iconoBtn"
                            aria-label={
                              u.activo
                                ? `Desactivar la cuenta de ${u.nombreCompleto}`
                                : `Reactivar la cuenta de ${u.nombreCompleto}`
                            }
                            title={u.activo ? 'Desactivar' : 'Reactivar'}
                            onClick={() => alternarActivo(u)}
                            disabled={activacion.enCurso}
                          >
                            <Icon name={u.activo ? 'close' : 'check'} size={16} stroke={1.8} />
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="panel">
          <div className="panel__head">
            <h2 className="panel__titulo">Roles</h2>
          </div>
          <div className="panel__cuerpo">
            <div className="ranking">
              {ROLES.map((r) => (
                <div
                  className="ranking__fila"
                  key={r.valor}
                  style={{ gridTemplateColumns: '1fr auto' }}
                >
                  <span>
                    <span className="tabla__principal">{r.texto}</span>
                    <span className="tabla__nota">{r.descripcion}</span>
                  </span>
                  <span className="badge badge--gris">{conteos[r.valor] ?? 0}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function Invitacion({ alta, cerrar, alInvitar }) {
  const [form, setForm] = useState({
    nombreCompleto: '',
    correo: '',
    rol: 'EDITOR',
    dependencia: '',
  })

  const campo = (clave) => ({
    value: form[clave],
    onChange: (e) => setForm((f) => ({ ...f, [clave]: e.target.value })),
    'aria-invalid': Boolean(alta.detalles?.[clave]) || undefined,
  })

  const enviar = async (evento) => {
    evento.preventDefault()
    if (await alta.ejecutar({ ...form, dependencia: form.dependencia || null })) alInvitar()
  }

  return (
    <form className="panel" style={{ marginBottom: 24 }} onSubmit={enviar}>
      <div className="panel__head">
        <h2 className="panel__titulo">Invitar a una cuenta nueva</h2>
        <button type="button" className="iconoBtn" onClick={cerrar} aria-label="Cerrar">
          <Icon name="close" size={16} stroke={2} />
        </button>
      </div>
      <div className="panel__cuerpo">
        <div className="grid grid--2" style={{ gap: 20 }}>
          <label className="campo">
            <span className="campo__label">Nombre completo</span>
            <input type="text" required placeholder="Nombre y apellidos" {...campo('nombreCompleto')} />
            {alta.detalles?.nombreCompleto ? (
              <span className="campo__error">{alta.detalles.nombreCompleto}</span>
            ) : null}
          </label>
          <label className="campo">
            <span className="campo__label">Correo institucional</span>
            <input type="email" required placeholder="nombre@itagui.gov.co" {...campo('correo')} />
            {alta.detalles?.correo ? (
              <span className="campo__error">{alta.detalles.correo}</span>
            ) : (
              <span className="campo__nota">Sólo correos del dominio del municipio.</span>
            )}
          </label>
          <label className="campo">
            <span className="campo__label">Rol</span>
            <Desplegable
              aria="Rol"
              valor={form.rol}
              opciones={ROLES.map((r) => ({
                valor: r.valor,
                texto: r.texto,
                nota: r.descripcion,
              }))}
              alCambiar={(v) => setForm((f) => ({ ...f, rol: v }))}
            />
            <span className="campo__nota">
              {ROLES.find((r) => r.valor === form.rol)?.descripcion}
            </span>
          </label>
          <label className="campo">
            <span className="campo__label">Dependencia</span>
            <input type="text" placeholder="Dirección de Turismo" {...campo('dependencia')} />
          </label>
        </div>
        <div className="pnl__acciones" style={{ marginTop: 20 }}>
          <button type="button" className="btn btn--ghost btn--sm" onClick={cerrar}>
            Cancelar
          </button>
          <button type="submit" className="btn btn--green btn--sm" disabled={alta.enCurso}>
            {alta.enCurso ? <Girador /> : null}
            Enviar invitación
          </button>
        </div>
      </div>
    </form>
  )
}

const iniciales = (nombre) =>
  (nombre ?? '')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('')

function cuando(fecha) {
  const minutos = Math.round((Date.now() - new Date(fecha).getTime()) / 60000)
  if (minutos < 60) return 'hace un momento'
  const horas = Math.round(minutos / 60)
  if (horas < 24) return `hace ${horas} h`
  const dias = Math.round(horas / 24)
  if (dias === 1) return 'ayer'
  if (dias < 30) return `hace ${dias} días`
  return new Date(fecha).toLocaleDateString('es-CO', { day: 'numeric', month: 'long' })
}
