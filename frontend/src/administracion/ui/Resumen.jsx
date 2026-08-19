import { Link } from 'react-router-dom'

import Icon from '@/compartido/ui/Icon.jsx'
import useConsulta from '@/compartido/datos/useConsulta.js'
import { Bloque } from '@/estados/ui/Esqueleto.jsx'
import ErrorCarga from '@/estados/ui/ErrorCarga.jsx'
import useSesion from '../datos/SesionContexto.jsx'
import { resumenPanel, rutaDePanel } from '../datos/panel.js'
import '../estilos/panel.css'

/**
 * 25 Resumen — tablero de entrada del panel.
 *
 * Todo lo de esta pantalla lo arma el servidor: el saludo, las tarjetas, lo
 * que vence hoy y la bitácora. Es deliberado —«qué está pendiente» depende de
 * plazos en días hábiles y de permisos, y ninguna de las dos cosas se puede
 * decidir en el navegador.
 */
export default function Resumen() {
  const { puede } = useSesion()
  const consulta = useConsulta(resumenPanel, [])
  const datos = consulta.datos

  if (consulta.error) {
    return (
      <div className="pnl">
        <ErrorCarga error={consulta.error} recargar={consulta.recargar} />
      </div>
    )
  }

  if (consulta.cargando || !datos) {
    return (
      <div className="pnl" aria-busy="true">
        <Bloque alto={520} radio={18} />
      </div>
    )
  }

  return (
    <div className="pnl">
      <div className="pnl__head">
        <div>
          <h1 className="pnl__titulo">{datos.saludo}</h1>
          <p className="pnl__bajada">{datos.fecha}</p>
        </div>
        <div className="pnl__acciones">
          {puede('sitios.escribir') ? (
            <Link to="/admin/sitios/nuevo" className="btn btn--green btn--sm">
              <Icon name="plus" size={16} stroke={2} />
              Nuevo sitio
            </Link>
          ) : null}
          {puede('eventos.escribir') ? (
            <Link to="/admin/eventos/nuevo" className="btn btn--ghost btn--sm">
              Nuevo evento
            </Link>
          ) : null}
          <Link to="/admin/anuncios" className="btn btn--ghost btn--sm">
            Editar portada
          </Link>
        </div>
      </div>

      <div className="kpis">
        {datos.tarjetas.map((t) => (
          <Link className="kpi" key={t.clave} to={rutaDePanel(t.ruta)}>
            <p className="kpi__label">{t.titulo}</p>
            <p className="kpi__valor">{t.valor}</p>
            <p className={`kpi__delta ${t.tono === 'aviso' ? 'is-baja' : ''}`}>
              <Icon name={t.tono === 'aviso' ? 'alert' : 'chart'} size={14} stroke={2} />
              {t.detalle}
            </p>
          </Link>
        ))}
      </div>

      <div className="pnl__seccion pnl__dos">
        <div className="panel">
          <div className="panel__head">
            <h2 className="panel__titulo">Lo que toca hoy</h2>
            <Link to="/admin/solicitudes" className="link-more" style={{ paddingBottom: 0 }}>
              Ver solicitudes <Icon name="arrowRight" size={16} stroke={1.8} />
            </Link>
          </div>
          {datos.tareas.length ? (
            <div className="tablaWrap">
              <table className="tabla">
                <thead>
                  <tr>
                    <th>Tarea</th>
                    <th>Detalle</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {datos.tareas.map((t, i) => (
                    <tr key={`${t.clave}-${t.ruta}-${i}`}>
                      <td>
                        <Link to={rutaDePanel(t.ruta)} className="tabla__principal">
                          {t.texto}
                        </Link>
                      </td>
                      <td>
                        <span
                          className={`badge badge--${t.urgencia === 'hoy' ? 'amarillo' : 'gris'}`}
                        >
                          {t.detalle}
                        </span>
                      </td>
                      <td className="tabla__acciones">
                        <Link to={rutaDePanel(t.ruta)} className="btn btn--ghost btn--sm">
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
              <p className="t-small">{datos.sinTareas ?? 'No queda nada pendiente para hoy.'}</p>
            </div>
          )}

          {datos.publicacionesProgramadas?.length ? (
            <div className="panel__cuerpo" style={{ borderTop: '1px solid var(--line)' }}>
              <p className="kpi__label" style={{ marginBottom: 12 }}>
                Publicaciones programadas
              </p>
              <div className="ranking">
                {datos.publicacionesProgramadas.map((p) => (
                  <div
                    className="ranking__fila"
                    key={p.ruta ?? p.texto}
                    style={{ gridTemplateColumns: '1fr auto' }}
                  >
                    <span className="t-small">{p.texto}</span>
                    <span className="t-small" style={{ fontSize: 13 }}>
                      {p.detalle}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </div>

        <div className="panel">
          <div className="panel__head">
            <h2 className="panel__titulo">Actividad reciente</h2>
          </div>
          <div className="panel__cuerpo">
            {datos.actividad.length ? (
              <div className="ranking">
                {datos.actividad.map((a) => (
                  <div className="ranking__fila" key={a.id} style={{ gridTemplateColumns: '1fr auto' }}>
                    <span className="t-small">{a.texto}</span>
                    <span className="t-small" style={{ fontSize: 13 }}>
                      {cuando(a.fecha)}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="t-small">Todavía no hay movimientos registrados.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

/**
 * «hace 2 h» en vez de la fecha completa: en una bitácora lo que importa es
 * cuán reciente es cada línea, no el instante exacto, que ya viene en
 * `fechaTexto` si hiciera falta.
 */
function cuando(fecha) {
  const minutos = Math.round((Date.now() - new Date(fecha).getTime()) / 60000)
  if (minutos < 1) return 'ahora'
  if (minutos < 60) return `hace ${minutos} min`
  const horas = Math.round(minutos / 60)
  if (horas < 24) return `hace ${horas} h`
  const dias = Math.round(horas / 24)
  return dias === 1 ? 'ayer' : `hace ${dias} días`
}
