import { useCallback, useState } from 'react'
import { Link } from 'react-router-dom'

import Icon from '@/compartido/ui/Icon.jsx'
import useConsulta from '@/compartido/datos/useConsulta.js'
import useDebounce from '@/compartido/datos/useDebounce.js'
import { EsqueletoTabla, Pildora } from '@/estados/ui/Esqueleto.jsx'
import ErrorCarga from '@/estados/ui/ErrorCarga.jsx'
import { listarPqrs, informeMensualPqrs, ESTADOS_PQRS, tonoDePqrs } from '../datos/panel.js'
import '../estilos/panel.css'

const TODAS = { valor: 'todas', texto: 'Todas' }

/**
 * 34 PQRS — bandeja de peticiones, quejas y reclamos.
 *
 * Los indicadores de arriba salen del informe mensual del servidor, que es el
 * mismo que reporta la Secretaría: dos cálculos distintos del cumplimiento del
 * término legal darían dos cifras distintas para el mismo mes.
 */
export default function Pqrs() {
  const [texto, setTexto] = useState('')
  const q = useDebounce(texto)
  const [estado, setEstado] = useState(TODAS.valor)
  const [pagina, setPagina] = useState(1)

  const consulta = useConsulta(
    useCallback(
      (senal) =>
        listarPqrs(
          { q, estado: estado === TODAS.valor ? undefined : estado, pagina, limite: 20 },
          senal,
        ),
      [q, estado, pagina],
    ),
    [q, estado, pagina],
  )

  const informe = useConsulta(informeMensualPqrs, [])

  const filas = consulta.datos?.datos ?? []
  const paginacion = consulta.datos?.paginacion
  const conteos = consulta.datos?.conteos ?? {}
  const mes = informe.datos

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

  const kpis = [
    { label: 'Sin resolver', valor: conteos.abiertas ?? '—' },
    { label: 'Radicadas este mes', valor: mes?.radicadas ?? '—' },
    { label: 'Vencidas', valor: mes?.vencidas ?? '—', alerta: Boolean(mes?.vencidas) },
    {
      label: 'Respuesta media',
      valor:
        mes?.promedioDiasHabiles == null
          ? '—'
          : `${String(mes.promedioDiasHabiles).replace('.', ',')} días hábiles`,
    },
  ]

  return (
    <div className="pnl">
      <div className="pnl__head">
        <div>
          <h1 className="pnl__titulo">PQRS</h1>
          <p className="pnl__bajada">
            Peticiones, quejas, reclamos y sugerencias radicadas desde el portal. El término de
            respuesta lo fija la ley según el tipo y lo cuenta el sistema en días hábiles.
            {mes?.cumplimiento != null
              ? ` Este mes se respondió dentro del plazo el ${mes.cumplimiento} %.`
              : ''}
          </p>
        </div>
      </div>

      <div className="kpis">
        {kpis.map((k) => (
          <div className="kpi" key={k.label}>
            <p className="kpi__label">{k.label}</p>
            <p className="kpi__valor" style={{ color: k.alerta ? '#b42318' : undefined }}>
              {k.valor}
            </p>
          </div>
        ))}
      </div>

      <div className="toolbar" style={{ marginTop: 32 }}>
        <div className="toolbar__buscar">
          <Icon name="search" size={18} style={{ color: 'var(--muted)', flex: '0 0 auto' }} />
          <input
            type="search"
            value={texto}
            onChange={(e) => {
              setTexto(e.target.value)
              setPagina(1)
            }}
            placeholder="Buscar por radicado, asunto o ciudadano…"
            aria-label="Buscar PQRS"
          />
          <Pildora texto="Buscando…" visible={consulta.refrescando} />
        </div>
        <div className="chips">
          {[TODAS, ...ESTADOS_PQRS].map((e) => (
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
                  <th>Asunto</th>
                  <th>Tipo</th>
                  <th>Ciudadano</th>
                  <th>Estado</th>
                  <th>Plazo</th>
                  <th />
                </tr>
              </thead>
              <tbody className={`transicion ${consulta.refrescando ? 'transicion--fuera' : ''}`}>
                {filas.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <Link to={`/admin/pqrs/${p.id}`} className="tabla__principal">
                        {p.asunto}
                      </Link>
                      <span className="tabla__nota">{p.radicado}</span>
                    </td>
                    <td className="t-small">{p.tipoTexto}</td>
                    <td className="t-small">
                      {p.ciudadano}
                      <span className="tabla__nota">
                        {p.asignadoA ? p.asignadoA.nombreCompleto : 'Sin asignar'}
                      </span>
                    </td>
                    <td>
                      <span className={`badge badge--${tonoDePqrs(p.estado)}`}>{p.estadoTexto}</span>
                    </td>
                    <td
                      className="t-small"
                      style={{ color: p.plazo?.vencido || p.plazo?.venceHoy ? '#b42318' : undefined }}
                    >
                      {p.plazo?.etiqueta ?? '—'}
                    </td>
                    <td className="tabla__acciones">
                      <Link to={`/admin/pqrs/${p.id}`} className="btn btn--ghost btn--sm">
                        Abrir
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
                ? 'Ninguna PQRS coincide con esa búsqueda.'
                : estado === TODAS.valor
                  ? 'Todavía no se ha radicado ninguna PQRS.'
                  : 'No hay PQRS en ese estado.'}
            </p>
          </div>
        )}

        {paginacion && paginacion.totalPaginas > 1 ? (
          <div className="panel__head" style={{ borderBottom: 0, borderTop: '1px solid var(--line)' }}>
            <p className="t-small">
              Mostrando {filas.length} de {paginacion.total} radicados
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
