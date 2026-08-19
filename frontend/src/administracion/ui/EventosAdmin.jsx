import { useCallback, useState } from 'react'
import { Link } from 'react-router-dom'

import Icon from '@/compartido/ui/Icon.jsx'
import useConsulta from '@/compartido/datos/useConsulta.js'
import useDebounce from '@/compartido/datos/useDebounce.js'
import { EsqueletoTabla, Pildora } from '@/estados/ui/Esqueleto.jsx'
import ErrorCarga from '@/estados/ui/ErrorCarga.jsx'
import { FILTROS, TODAS } from '@/agenda/datos/eventos.js'
import useSesion from '../datos/SesionContexto.jsx'
import { listarEventosAdmin, estadoDeEvento } from '../datos/panel.js'
import '../estilos/panel.css'

/** 30 Eventos — programación de la agenda. */
export default function EventosAdmin() {
  const { puede } = useSesion()
  const [texto, setTexto] = useState('')
  const q = useDebounce(texto)
  const [categoria, setCategoria] = useState(TODAS.valor)
  const [pagina, setPagina] = useState(1)

  const consulta = useConsulta(
    useCallback(
      (senal) =>
        listarEventosAdmin(
          {
            q,
            categoria: categoria === TODAS.valor ? undefined : categoria,
            pagina,
            limite: 20,
            orden: 'proximos',
          },
          senal,
        ),
      [q, categoria, pagina],
    ),
    [q, categoria, pagina],
  )

  const filas = consulta.datos?.datos ?? []
  const paginacion = consulta.datos?.paginacion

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
          <h1 className="pnl__titulo">Eventos</h1>
          <p className="pnl__bajada">
            {paginacion ? `${paginacion.total} eventos` : 'Cargando la agenda'} en el calendario del
            municipio, ordenados por los que vienen primero.
          </p>
        </div>
        {puede('eventos.escribir') ? (
          <div className="pnl__acciones">
            <Link to="/admin/eventos/nuevo" className="btn btn--green btn--sm">
              <Icon name="plus" size={16} stroke={2} />
              Nuevo evento
            </Link>
          </div>
        ) : null}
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
            placeholder="Buscar evento…"
            aria-label="Buscar evento"
          />
          <Pildora texto="Buscando…" visible={consulta.refrescando} />
        </div>
        <div className="chips">
          {FILTROS.map((f) => (
            <button
              key={f.valor}
              type="button"
              className={`chip chip--plano ${categoria === f.valor ? 'is-activo' : ''}`}
              aria-pressed={categoria === f.valor}
              onClick={() => {
                setCategoria(f.valor)
                setPagina(1)
              }}
            >
              {f.texto}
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
                  <th>Evento</th>
                  <th>Categoría</th>
                  <th>Fecha</th>
                  <th>Lugar</th>
                  <th>Estado</th>
                  <th />
                </tr>
              </thead>
              <tbody className={`transicion ${consulta.refrescando ? 'transicion--fuera' : ''}`}>
                {filas.map((e) => {
                  const marca = estadoDeEvento(e.estado)
                  return (
                    <tr key={e.id}>
                      <td>
                        <Link to={`/admin/eventos/${e.id}`} className="tabla__principal">
                          {e.titulo}
                        </Link>
                        <span className="tabla__nota">
                          {e.entradaLibre ? 'Entrada libre' : (e.costo ?? 'Entrada con costo')}
                          {e.cierreDeVias?.aplica ? ' · con cierre de vías' : ''}
                        </span>
                      </td>
                      <td className="t-small">{e.categoria}</td>
                      <td className="t-small">
                        {fechaCorta(e.fecha)}
                        {e.todoElDia ? '' : ` · ${e.horaInicio}`}
                      </td>
                      <td className="t-small">{e.lugar}</td>
                      <td>
                        <span className={`badge badge--${marca.tono}`}>{marca.texto}</span>
                      </td>
                      <td className="tabla__acciones">
                        <Link
                          to={`/agenda/${e.slug}`}
                          className="iconoBtn"
                          aria-label={`Ver ${e.titulo} en el portal`}
                        >
                          <Icon name="eye" size={16} stroke={1.6} />
                        </Link>
                        <Link
                          to={`/admin/eventos/${e.id}`}
                          className="iconoBtn"
                          aria-label={`Editar ${e.titulo}`}
                        >
                          <Icon name="edit" size={16} stroke={1.6} />
                        </Link>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="panel__cuerpo">
            <p className="t-small">Ningún evento coincide con ese filtro.</p>
          </div>
        )}

        {paginacion && paginacion.totalPaginas > 1 ? (
          <div className="panel__head" style={{ borderBottom: 0, borderTop: '1px solid var(--line)' }}>
            <p className="t-small">
              Mostrando {filas.length} de {paginacion.total} eventos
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

/// El listado del panel devuelve la fecha en ISO completo, no el texto largo.
const fechaCorta = (iso) =>
  iso
    ? new Date(iso).toLocaleDateString('es-CO', { day: 'numeric', month: 'short', year: 'numeric' })
    : '—'
