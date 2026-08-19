import { useCallback, useState } from 'react'
import { Link } from 'react-router-dom'

import Icon from '@/compartido/ui/Icon.jsx'
import useConsulta from '@/compartido/datos/useConsulta.js'
import useDebounce from '@/compartido/datos/useDebounce.js'
import { EsqueletoTabla, Pildora } from '@/estados/ui/Esqueleto.jsx'
import ErrorCarga from '@/estados/ui/ErrorCarga.jsx'
import useSesion from '../datos/SesionContexto.jsx'
import {
  listarSitiosAdmin,
  urlExportarSitios,
  ESTADOS_SITIO,
  estadoDeSitio,
} from '../datos/panel.js'
import '../estilos/panel.css'

const TODOS = { valor: 'todos', texto: 'Todos' }

/**
 * 26 Sitios — listado editable del inventario.
 *
 * El filtrado y la paginación los hace el servidor. Traerse los veinticuatro
 * registros para filtrarlos aquí funcionaría hoy y dejaría de funcionar el día
 * que el inventario crezca, que es exactamente lo que el panel existe para
 * conseguir.
 */
export default function SitiosAdmin() {
  const { puede } = useSesion()
  const [texto, setTexto] = useState('')
  const q = useDebounce(texto)
  const [estado, setEstado] = useState(TODOS.valor)
  const [pagina, setPagina] = useState(1)

  const consulta = useConsulta(
    useCallback(
      (senal) =>
        listarSitiosAdmin(
          { q, estado: estado === TODOS.valor ? undefined : estado, pagina, limite: 20 },
          senal,
        ),
      [q, estado, pagina],
    ),
    [q, estado, pagina],
  )

  const filas = consulta.datos?.datos ?? []
  const paginacion = consulta.datos?.paginacion
  const conteos = consulta.datos?.conteos ?? {}
  const traduccion = consulta.datos?.traduccion

  const cambiarEstado = (valor) => {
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
          <h1 className="pnl__titulo">Sitios</h1>
          <p className="pnl__bajada">
            {paginacion ? `${paginacion.total} registros` : 'Cargando el inventario'} en el
            inventario turístico municipal.
            {traduccion && traduccion.total
              ? ` ${traduccion.traducidos} de ${traduccion.total} traducidos al inglés (${traduccion.porcentaje} %).`
              : ''}
          </p>
        </div>
        <div className="pnl__acciones">
          {puede('informes.generar') ? (
            <a
              href={urlExportarSitios({ estado: estado === TODOS.valor ? undefined : estado, q })}
              className="btn btn--ghost btn--sm"
            >
              <Icon name="download" size={16} stroke={1.8} />
              Exportar
            </a>
          ) : null}
          {puede('sitios.escribir') ? (
            <Link to="/admin/sitios/nuevo" className="btn btn--green btn--sm">
              <Icon name="plus" size={16} stroke={2} />
              Nuevo sitio
            </Link>
          ) : null}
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
            placeholder="Buscar por nombre…"
            aria-label="Buscar sitio"
          />
          <Pildora texto="Buscando…" visible={consulta.refrescando} />
        </div>
        <div className="chips">
          {[TODOS, ...ESTADOS_SITIO.map((e) => ({ valor: e.valor, texto: e.texto }))].map((e) => (
            <button
              key={e.valor}
              type="button"
              className={`chip chip--plano ${estado === e.valor ? 'is-activo' : ''}`}
              aria-pressed={estado === e.valor}
              onClick={() => cambiarEstado(e.valor)}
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
                  <th>Comuna</th>
                  <th>Estado</th>
                  <th>Valoración</th>
                  <th />
                </tr>
              </thead>
              <tbody className={`transicion ${consulta.refrescando ? 'transicion--fuera' : ''}`}>
                {filas.map((s) => {
                  const marca = estadoDeSitio(s.estado)
                  return (
                    <tr key={s.id}>
                      <td>
                        <Link to={`/admin/sitios/${s.id}`} className="tabla__principal">
                          {s.nombre}
                        </Link>
                        <span className="tabla__nota">/sitios/{s.slug}</span>
                      </td>
                      <td className="t-small">{s.categoria?.nombre}</td>
                      <td className="t-small">{s.comuna}</td>
                      <td>
                        <span className={`badge badge--${marca.tono}`}>{marca.texto}</span>
                      </td>
                      <td className="t-small">
                        {String(s.calificacion ?? '—').replace('.', ',')} · {s.totalResenas}
                      </td>
                      <td className="tabla__acciones">
                        <Link
                          to={`/sitios/${s.slug}`}
                          className="iconoBtn"
                          aria-label={`Ver ${s.nombre} en el portal`}
                        >
                          <Icon name="eye" size={16} stroke={1.6} />
                        </Link>
                        <Link
                          to={`/admin/sitios/${s.id}`}
                          className="iconoBtn"
                          aria-label={`Editar ${s.nombre}`}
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
            <p className="t-small">
              {q || estado !== TODOS.valor
                ? 'Ningún sitio coincide con ese filtro.'
                : 'Todavía no hay sitios en el inventario.'}
            </p>
          </div>
        )}

        {paginacion ? (
          <div className="panel__head" style={{ borderBottom: 0, borderTop: '1px solid var(--line)' }}>
            <p className="t-small">
              Mostrando {filas.length} de {paginacion.total} registros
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
