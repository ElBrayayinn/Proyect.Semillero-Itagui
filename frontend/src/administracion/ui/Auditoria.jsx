import { useCallback, useState } from 'react'

import Icon from '@/compartido/ui/Icon.jsx'
import Desplegable from '@/compartido/ui/Desplegable.jsx'
import CampoFecha from '@/compartido/ui/CampoFecha.jsx'
import useConsulta from '@/compartido/datos/useConsulta.js'
import { EsqueletoTabla, Pildora } from '@/estados/ui/Esqueleto.jsx'
import ErrorCarga from '@/estados/ui/ErrorCarga.jsx'
import { listarAuditoria } from '../datos/panel.js'
import '../estilos/panel.css'

const TODO = ''

/**
 * 40 Bitácora de auditoría.
 *
 * Es la pantalla que respalda la frase que aparece por todo el panel: «queda
 * registrado». Sin ella, la promesa no se puede comprobar y el registro no
 * sirve para lo que existe —saber quién cambió qué cuando algo sale mal—.
 *
 * Sólo lee. La bitácora no se edita ni se borra desde aquí, ni debería poder
 * hacerse desde ninguna parte: un registro que su propio autor puede retocar
 * deja de ser una prueba.
 */
export default function Auditoria() {
  const [entidad, setEntidad] = useState(TODO)
  const [accion, setAccion] = useState(TODO)
  const [usuarioId, setUsuarioId] = useState(TODO)
  const [desde, setDesde] = useState('')
  const [hasta, setHasta] = useState('')
  const [pagina, setPagina] = useState(1)

  const consulta = useConsulta(
    useCallback(
      (senal) =>
        listarAuditoria(
          {
            entidad: entidad || undefined,
            accion: accion || undefined,
            usuarioId: usuarioId || undefined,
            desde: desde || undefined,
            hasta: hasta || undefined,
            pagina,
            limite: 30,
          },
          senal,
        ),
      [entidad, accion, usuarioId, desde, hasta, pagina],
    ),
    [entidad, accion, usuarioId, desde, hasta, pagina],
  )

  const filas = consulta.datos?.datos ?? []
  const paginacion = consulta.datos?.paginacion
  /// Los filtros los arma el servidor con lo que de verdad hay registrado: no
  /// tiene sentido ofrecer «recorrido» si nadie ha tocado uno nunca.
  const filtros = consulta.datos?.filtros ?? {}

  const cambiar = (aplicar) => (valor) => {
    aplicar(valor)
    setPagina(1)
  }

  const limpiar = () => {
    setEntidad(TODO)
    setAccion(TODO)
    setUsuarioId(TODO)
    setDesde('')
    setHasta('')
    setPagina(1)
  }

  const hayFiltros = Boolean(entidad || accion || usuarioId || desde || hasta)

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

  return (
    <div className="pnl">
      <div className="pnl__head">
        <div>
          <h1 className="pnl__titulo">Bitácora</h1>
          <p className="pnl__bajada">
            Todo lo que se hace en el panel queda anotado aquí con su autor, la hora y el valor
            anterior. {paginacion ? `${paginacion.total} movimientos registrados.` : ''}
          </p>
        </div>
        {hayFiltros ? (
          <div className="pnl__acciones">
            <button type="button" className="btn btn--ghost btn--sm" onClick={limpiar}>
              Quitar filtros
            </button>
          </div>
        ) : null}
      </div>

      <div className="toolbar">
        <div className="chips" style={{ flex: 1 }}>
          <div style={{ width: 210 }}>
            <Desplegable
              compacto
              aria="Filtrar por tipo de registro"
              valor={entidad}
              marcador="Todo el contenido"
              opciones={[
                { valor: TODO, texto: 'Todo el contenido' },
                ...(filtros.entidades ?? []).map((e) => ({
                  valor: e.valor,
                  texto: capitalizar(e.texto),
                  nota: `${e.total} ${e.total === 1 ? 'movimiento' : 'movimientos'}`,
                })),
              ]}
              alCambiar={cambiar(setEntidad)}
            />
          </div>

          <div style={{ width: 190 }}>
            <Desplegable
              compacto
              aria="Filtrar por acción"
              valor={accion}
              marcador="Cualquier acción"
              opciones={[
                { valor: TODO, texto: 'Cualquier acción' },
                ...(filtros.acciones ?? []).map((a) => ({
                  valor: a.valor,
                  texto: capitalizar(a.texto ?? a.valor),
                  nota: a.total ? `${a.total}` : undefined,
                })),
              ]}
              alCambiar={cambiar(setAccion)}
            />
          </div>

          {filtros.usuarios?.length ? (
            <div style={{ width: 210 }}>
              <Desplegable
                compacto
                aria="Filtrar por usuario"
                valor={usuarioId}
                marcador="Cualquier persona"
                opciones={[
                  { valor: TODO, texto: 'Cualquier persona' },
                  ...filtros.usuarios.map((u) => ({
                    valor: u.id ?? u.valor,
                    texto: u.nombreCompleto ?? u.texto,
                  })),
                ]}
                alCambiar={cambiar(setUsuarioId)}
              />
            </div>
          ) : null}

          <div style={{ width: 190 }}>
            <CampoFecha compacto aria="Desde" valor={desde} alCambiar={cambiar(setDesde)} />
          </div>
          <div style={{ width: 190 }}>
            <CampoFecha compacto aria="Hasta" valor={hasta} alCambiar={cambiar(setHasta)} />
          </div>

          <Pildora texto="Filtrando…" visible={consulta.refrescando} />
        </div>
      </div>

      <div className="panel" aria-busy={consulta.cargando}>
        {consulta.cargando ? (
          <div className="panel__cuerpo">
            <EsqueletoTabla filas={10} columnas={4} />
          </div>
        ) : filas.length ? (
          <div className="tablaWrap">
            <table className="tabla">
              <thead>
                <tr>
                  <th>Qué pasó</th>
                  <th>Quién</th>
                  <th>Cuándo</th>
                  <th>Detalle</th>
                </tr>
              </thead>
              <tbody className={`transicion ${consulta.refrescando ? 'transicion--fuera' : ''}`}>
                {filas.map((r) => (
                  <tr key={r.id}>
                    <td>
                      {/* El texto lo redacta el servidor, que es quien conoce
                          el vocabulario de cada módulo. */}
                      <span className="tabla__principal">{r.texto}</span>
                      <span className="tabla__nota">
                        {r.entidad}
                        {r.entidadId ? ` · ${r.entidadId}` : ''}
                      </span>
                    </td>
                    <td className="t-small">
                      {r.usuario?.nombreCompleto ?? 'El sistema'}
                      <span className="tabla__nota">{r.usuario?.correo}</span>
                    </td>
                    <td className="t-small">
                      {r.fechaTexto}
                      <span className="tabla__nota">{r.ip}</span>
                    </td>
                    <td>
                      <Cambios cambios={r.cambios} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="panel__cuerpo">
            <p className="t-small">
              {hayFiltros
                ? 'Ningún movimiento coincide con esos filtros.'
                : 'Todavía no hay nada registrado.'}
            </p>
          </div>
        )}

        {paginacion && paginacion.totalPaginas > 1 ? (
          <div className="panel__head" style={{ borderBottom: 0, borderTop: '1px solid var(--line)' }}>
            <p className="t-small">
              Página {paginacion.pagina} de {paginacion.totalPaginas}
            </p>
            <div className="pnl__acciones">
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                disabled={pagina <= 1}
                onClick={() => setPagina(pagina - 1)}
              >
                Anterior
              </button>
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                disabled={pagina >= paginacion.totalPaginas}
                onClick={() => setPagina(pagina + 1)}
              >
                Siguiente
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  )
}

/**
 * Qué cambió, campo por campo.
 *
 * Va plegado porque en una tabla de treinta filas el detalle estorba más de lo
 * que informa; se abre en la línea que interesa. Lo que importa de verdad es
 * el valor *anterior*: es lo que permite deshacer a mano una edición mala.
 */
function Cambios({ cambios }) {
  if (!cambios) return <span className="t-small">—</span>

  const antes = cambios.antes ?? {}
  const despues = cambios.despues ?? {}
  const claves = [...new Set([...Object.keys(antes), ...Object.keys(despues)])]

  if (!claves.length) return <span className="t-small">—</span>

  return (
    <details>
      <summary className="t-small" style={{ cursor: 'pointer' }}>
        {claves.length} {claves.length === 1 ? 'campo' : 'campos'}
      </summary>
      <div className="stack" style={{ gap: 6, marginTop: 8 }}>
        {claves.map((clave) => (
          <div className="t-small" key={clave} style={{ fontSize: 13 }}>
            <strong style={{ fontWeight: 600 }}>{clave}</strong>
            {clave in antes ? (
              <>
                {': '}
                <span style={{ textDecoration: 'line-through', opacity: 0.7 }}>
                  {resumir(antes[clave])}
                </span>
              </>
            ) : (
              ': '
            )}
            {clave in despues ? <> → {resumir(despues[clave])}</> : null}
          </div>
        ))}
      </div>
    </details>
  )
}

/** Un valor cualquiera reducido a algo que quepa en una celda. */
function resumir(valor) {
  if (valor === null || valor === undefined) return 'vacío'
  if (typeof valor === 'boolean') return valor ? 'sí' : 'no'
  if (Array.isArray(valor)) return `${valor.length} elementos`
  if (typeof valor === 'object') return 'varios campos'
  const texto = String(valor)
  return texto.length > 60 ? `${texto.slice(0, 60)}…` : texto
}

const capitalizar = (t) => (t ? t.charAt(0).toUpperCase() + t.slice(1) : t)
