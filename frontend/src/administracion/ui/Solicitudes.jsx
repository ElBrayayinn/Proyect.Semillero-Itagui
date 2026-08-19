import { useCallback, useState } from 'react'
import { Link } from 'react-router-dom'

import Icon from '@/compartido/ui/Icon.jsx'
import useConsulta from '@/compartido/datos/useConsulta.js'
import useDebounce from '@/compartido/datos/useDebounce.js'
import { EsqueletoTabla, Pildora } from '@/estados/ui/Esqueleto.jsx'
import ErrorCarga from '@/estados/ui/ErrorCarga.jsx'
import { listarSolicitudes, ESTADOS_SOLICITUD, tonoDeSolicitud } from '../datos/panel.js'
import '../estilos/panel.css'

const TODAS = { valor: 'todas', texto: 'Todas' }

/**
 * 28 Solicitudes — bandeja de registros por verificar.
 *
 * El filtro por defecto son las nuevas y no «todas»: quien abre esta pantalla
 * viene a atender lo que entró, no a revisar el histórico. Lo aprobado y lo
 * rechazado sigue a un clic.
 */
export default function Solicitudes() {
  const [texto, setTexto] = useState('')
  const q = useDebounce(texto)
  const [estado, setEstado] = useState('NUEVA')
  const [pagina, setPagina] = useState(1)

  const consulta = useConsulta(
    useCallback(
      (senal) =>
        listarSolicitudes(
          { q, estado: estado === TODAS.valor ? undefined : estado, pagina, limite: 20 },
          senal,
        ),
      [q, estado, pagina],
    ),
    [q, estado, pagina],
  )

  const filas = consulta.datos?.datos ?? []
  const paginacion = consulta.datos?.paginacion
  const conteos = consulta.datos?.conteos ?? {}

  const filtrar = (valor) => {
    setEstado(valor)
    setPagina(1)
  }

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
          <h1 className="pnl__titulo">Solicitudes</h1>
          <p className="pnl__bajada">
            Registros enviados desde el formulario público. El plazo legal de verificación es de
            cinco días hábiles.
            {conteos.abiertas ? ` Hay ${conteos.abiertas} sin resolver.` : ''}
          </p>
        </div>
      </div>

      <div className="toolbar">
        <div className="toolbar__buscar">
          <Icon name="search" size={18} style={{ color: 'var(--muted)', flex: '0 0 auto' }} />
          <input
            type="search"
            value={texto}
            onChange={(e) => {
              setTexto(e.target.value)
              setPagina(1)
            }}
            placeholder="Buscar por radicado, sitio o solicitante…"
            aria-label="Buscar solicitud"
          />
          <Pildora texto="Buscando…" visible={consulta.refrescando} />
        </div>
        <div className="chips">
          {[...ESTADOS_SOLICITUD, TODAS].map((e) => (
            <button
              key={e.valor}
              type="button"
              className={`chip chip--plano ${estado === e.valor ? 'is-activo' : ''}`}
              aria-pressed={estado === e.valor}
              onClick={() => filtrar(e.valor)}
            >
              {e.texto}
              {conteos[e.valor] ? ` · ${conteos[e.valor]}` : ''}
            </button>
          ))}
        </div>
      </div>

      <div className="panel" aria-busy={consulta.cargando}>
        {consulta.cargando ? (
          <div className="panel__cuerpo">
            <EsqueletoTabla filas={8} columnas={6} />
          </div>
        ) : filas.length ? (
          <div className="tablaWrap">
            <table className="tabla">
              <thead>
                <tr>
                  <th>Sitio</th>
                  <th>Categoría</th>
                  <th>Solicitante</th>
                  <th>Estado</th>
                  <th>Plazo</th>
                  <th />
                </tr>
              </thead>
              <tbody className={`transicion ${consulta.refrescando ? 'transicion--fuera' : ''}`}>
                {filas.map((s) => (
                  <tr key={s.id}>
                    <td>
                      <Link to={`/admin/solicitudes/${s.id}`} className="tabla__principal">
                        {s.nombreSitio}
                      </Link>
                      <span className="tabla__nota">{s.radicado}</span>
                    </td>
                    <td className="t-small">
                      {s.categoria?.nombre}
                      <span className="tabla__nota">{s.comuna ?? s.direccion}</span>
                    </td>
                    <td className="t-small">
                      {s.solicitante}
                      <span className="tabla__nota">
                        {s.asignadoA ? `Asignada a ${s.asignadoA.nombreCompleto}` : 'Sin asignar'}
                      </span>
                    </td>
                    <td>
                      <span className={`badge badge--${tonoDeSolicitud(s.estado)}`}>
                        {s.estadoTexto}
                      </span>
                    </td>
                    {/* El plazo lo calcula el servidor: es un término legal en
                        días hábiles y depende del calendario de festivos, que
                        el navegador no conoce. */}
                    <td
                      className="t-small"
                      style={{ color: s.plazo?.vencido || s.plazo?.venceHoy ? '#b42318' : undefined }}
                    >
                      {s.plazo?.etiqueta ?? '—'}
                    </td>
                    <td className="tabla__acciones">
                      <Link to={`/admin/solicitudes/${s.id}`} className="btn btn--ghost btn--sm">
                        Revisar
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="panel__cuerpo">
            <p className="t-small">
              {q
                ? 'Ninguna solicitud coincide con esa búsqueda.'
                : estado === TODAS.valor
                  ? 'Todavía no ha llegado ninguna solicitud.'
                  : 'No hay solicitudes en ese estado.'}
            </p>
          </div>
        )}

        {paginacion && paginacion.totalPaginas > 1 ? (
          <div className="panel__head" style={{ borderBottom: 0, borderTop: '1px solid var(--line)' }}>
            <p className="t-small">
              Mostrando {filas.length} de {paginacion.total} solicitudes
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
