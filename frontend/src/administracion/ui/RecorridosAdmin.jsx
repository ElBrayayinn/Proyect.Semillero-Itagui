import { useCallback, useState } from 'react'
import { Link } from 'react-router-dom'

import Icon from '@/compartido/ui/Icon.jsx'
import useConsulta from '@/compartido/datos/useConsulta.js'
import useDebounce from '@/compartido/datos/useDebounce.js'
import { EsqueletoTabla, Pildora } from '@/estados/ui/Esqueleto.jsx'
import ErrorCarga from '@/estados/ui/ErrorCarga.jsx'
import { FILTROS, TODOS } from '@/recorridos/datos/recorridos.js'
import useSesion from '../datos/SesionContexto.jsx'
import { listarRecorridosAdmin, estadoDeSitio } from '../datos/panel.js'
import '../estilos/panel.css'

/** Minutos a «3 h 30 min», que es como se leen en la tabla. */
function enHoras(minutos) {
  if (!Number.isFinite(minutos)) return '—'
  const horas = Math.floor(minutos / 60)
  const resto = minutos % 60
  if (!horas) return `${resto} min`
  return resto ? `${horas} h ${resto} min` : `${horas} h`
}

/** Metros a kilómetros con una decimal, en formato colombiano. */
const enKilometros = (metros) =>
  Number.isFinite(metros) ? `${(metros / 1000).toFixed(1).replace('.', ',')} km` : '—'

/**
 * 32 Recorridos.
 *
 * La tabla enfrenta la duración declarada con la calculada porque son dos cosas
 * distintas: la primera la escribe quien arma el recorrido y la segunda sale de
 * las paradas y las caminatas entre ellas. Cuando se separan, el portal publica
 * un aviso, y quien edita necesita ver eso antes que nadie.
 */
export default function RecorridosAdmin() {
  const { puede } = useSesion()
  const [texto, setTexto] = useState('')
  const q = useDebounce(texto)
  const [tipo, setTipo] = useState(TODOS.valor)

  const consulta = useConsulta(
    useCallback(
      (senal) =>
        listarRecorridosAdmin(
          { q, tipo: tipo === TODOS.valor || tipo === 'accesible' ? undefined : tipo, limite: 50 },
          senal,
        ),
      [q, tipo],
    ),
    [q, tipo],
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
          <h1 className="pnl__titulo">Recorridos</h1>
          <p className="pnl__bajada">
            {paginacion ? `${paginacion.total} itinerarios curados` : 'Cargando los itinerarios'}.
            Cada uno encadena paradas del inventario y calcula tiempos a partir de ellas.
          </p>
        </div>
        {puede('recorridos.escribir') ? (
          <div className="pnl__acciones">
            <Link to="/admin/recorridos/nuevo" className="btn btn--green btn--sm">
              <Icon name="plus" size={16} stroke={2} />
              Nuevo recorrido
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
            onChange={(e) => setTexto(e.target.value)}
            placeholder="Buscar recorrido…"
            aria-label="Buscar recorrido"
          />
          <Pildora texto="Buscando…" visible={consulta.refrescando} />
        </div>
        <div className="chips">
          {FILTROS.filter((f) => !f.esBandera).map((f) => (
            <button
              key={f.valor}
              type="button"
              className={`chip chip--plano ${tipo === f.valor ? 'is-activo' : ''}`}
              aria-pressed={tipo === f.valor}
              onClick={() => setTipo(f.valor)}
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
                  <th>Recorrido</th>
                  <th>Tipo</th>
                  <th>Paradas</th>
                  <th>Distancia</th>
                  <th>Duración declarada</th>
                  <th>Duración real</th>
                  <th>Estado</th>
                  <th />
                </tr>
              </thead>
              <tbody className={`transicion ${consulta.refrescando ? 'transicion--fuera' : ''}`}>
                {filas.map((r) => {
                  const marca = estadoDeSitio(r.estado)
                  const desviado =
                    Number.isFinite(r.duracionDeclaradaMinutos) &&
                    Number.isFinite(r.duracionCalculadaMinutos) &&
                    Math.abs(r.duracionCalculadaMinutos - r.duracionDeclaradaMinutos) > 15

                  return (
                    <tr key={r.id}>
                      <td>
                        <Link to={`/admin/recorridos/${r.id}`} className="tabla__principal">
                          {r.nombre}
                        </Link>
                        <span className="tabla__nota">
                          /recorridos/{r.slug}
                          {r.ofreceGuia ? ' · con guía' : ''}
                        </span>
                      </td>
                      <td className="t-small">{r.tipo}</td>
                      <td className="t-small">{r.totalParadas}</td>
                      <td className="t-small">{enKilometros(r.distanciaCalculadaMetros)}</td>
                      <td className="t-small">{enHoras(r.duracionDeclaradaMinutos)}</td>
                      <td className="t-small">
                        {enHoras(r.duracionCalculadaMinutos)}
                        {desviado ? (
                          <span className="badge badge--amarillo" style={{ marginLeft: 8 }}>
                            No cuadra
                          </span>
                        ) : null}
                      </td>
                      <td>
                        <span className={`badge badge--${marca.tono}`}>{marca.texto}</span>
                      </td>
                      <td className="tabla__acciones">
                        <Link
                          to={`/recorridos/${r.slug}`}
                          className="iconoBtn"
                          aria-label={`Ver ${r.nombre} en el portal`}
                        >
                          <Icon name="eye" size={16} stroke={1.6} />
                        </Link>
                        <Link
                          to={`/admin/recorridos/${r.id}`}
                          className="iconoBtn"
                          aria-label={`Editar ${r.nombre}`}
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
            <p className="t-small">Ningún recorrido coincide con ese filtro.</p>
          </div>
        )}
      </div>
    </div>
  )
}
