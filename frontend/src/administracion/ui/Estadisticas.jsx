import { useCallback, useState } from 'react'

import Desplegable from '@/compartido/ui/Desplegable.jsx'
import useConsulta from '@/compartido/datos/useConsulta.js'
import { Bloque } from '@/estados/ui/Esqueleto.jsx'
import ErrorCarga from '@/estados/ui/ErrorCarga.jsx'
import { estadisticas, PERIODOS } from '../datos/panel.js'
import '../estilos/panel.css'

/**
 * 36 Estadísticas — uso del portal.
 *
 * La analítica es propia y agregada: no hay identificadores de persona, sólo
 * conteos por día, dispositivo y procedencia. Por eso esta pantalla no ofrece
 * «ver el detalle de una visita»: ese detalle no se guarda.
 */
export default function Estadisticas() {
  const [periodo, setPeriodo] = useState('30d')

  const consulta = useConsulta(
    useCallback((senal) => estadisticas(periodo, senal), [periodo]),
    [periodo],
  )

  const datos = consulta.datos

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
          <h1 className="pnl__titulo">Estadísticas</h1>
          <p className="pnl__bajada">
            Uso del portal en {datos?.texto ?? 'el periodo elegido'}. Datos agregados y anonimizados
            según la política de tratamiento del municipio.
          </p>
        </div>
        <div className="pnl__acciones">
          <div style={{ width: 180 }}>
            <Desplegable
              compacto
              aria="Periodo"
              valor={periodo}
              opciones={PERIODOS.map((p) => ({ valor: p.valor, texto: `Últimos ${p.texto}` }))}
              alCambiar={setPeriodo}
            />
          </div>
        </div>
      </div>

      {consulta.cargando || !datos ? (
        <Bloque alto={560} radio={18} />
      ) : (
        <div className={`transicion ${consulta.refrescando ? 'transicion--fuera' : ''}`}>
          <div className="kpis">
            {datos.tarjetas.map((t) => (
              <div className="kpi" key={t.clave}>
                <p className="kpi__label">{t.etiqueta}</p>
                <p className="kpi__valor">
                  {t.valor.toLocaleString('es-CO')}
                  {t.sufijo ?? ''}
                </p>
                <p className={`kpi__delta ${t.variacion?.sube === false ? 'is-baja' : ''}`}>
                  {t.variacion?.texto}
                </p>
              </div>
            ))}
          </div>

          <Serie serie={datos.serie} />

          <div className="pnl__seccion pnl__dos">
            <Ranking
              titulo="Sitios más vistos"
              filas={datos.masVistos?.sitios ?? []}
              vacio="Todavía no hay visitas registradas a las fichas."
            />
            <Ranking
              titulo="Recorridos más vistos"
              filas={datos.masVistos?.recorridos ?? []}
              vacio="Todavía no hay visitas registradas a los recorridos."
            />
          </div>

          <div className="pnl__seccion pnl__dos">
            <Reparto
              titulo="Desde qué dispositivo"
              filas={datos.dispositivos ?? []}
              vacio="Sin sesiones en el periodo."
            />
            <Reparto
              titulo="De dónde llegan"
              filas={datos.procedencias ?? []}
              vacio="Sin procedencias registradas."
            />
          </div>

          <div className="pnl__seccion pnl__dos">
            <div className="panel">
              <div className="panel__head">
                <h2 className="panel__titulo">Búsquedas sin resultado</h2>
              </div>
              <div className="panel__cuerpo">
                {/* Lo que la gente buscó y el portal no supo responder: es la
                    lista de lo que falta en el inventario, no una métrica de
                    vanidad. */}
                {datos.huecos?.length ? (
                  <div className="ranking">
                    {datos.huecos.map((h) => (
                      <div
                        className="ranking__fila"
                        key={h.termino}
                        style={{ gridTemplateColumns: '1fr auto' }}
                      >
                        <span className="tabla__principal">{h.termino}</span>
                        <span className="badge badge--gris">{h.total}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="t-small">Todas las búsquedas del periodo dieron resultados.</p>
                )}
              </div>
            </div>

            <div className="panel">
              <div className="panel__head">
                <h2 className="panel__titulo">Cómo llegan al sitio</h2>
              </div>
              <div className="panel__cuerpo">
                <div className="ranking">
                  <div className="ranking__fila" style={{ gridTemplateColumns: '1fr auto' }}>
                    <span className="tabla__principal">Rutas iniciadas</span>
                    <span className="t-small">
                      {(datos.rutas?.iniciadas ?? 0).toLocaleString('es-CO')}
                    </span>
                  </div>
                  <div className="ranking__fila" style={{ gridTemplateColumns: '1fr auto' }}>
                    <span className="tabla__principal">Llegadas confirmadas</span>
                    <span className="t-small">
                      {(datos.rutas?.llegadas ?? 0).toLocaleString('es-CO')}
                    </span>
                  </div>
                  <div className="ranking__fila" style={{ gridTemplateColumns: '1fr auto' }}>
                    <span className="tabla__principal">Tasa de llegada</span>
                    <span className="t-small">{datos.rutas?.tasaLlegada ?? 0} %</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

/**
 * Serie diaria. Con 30 o 60 puntos las etiquetas no caben todas, así que sólo
 * se rotulan las que dejan sitio: la forma de la curva se lee igual y el eje
 * no se convierte en una mancha.
 */
function Serie({ serie = [] }) {
  if (!serie.length) return null
  const max = Math.max(...serie.map((s) => s.total), 1)
  const cada = Math.ceil(serie.length / 12)

  return (
    <div className="pnl__seccion">
      <div className="panel">
        <div className="panel__head">
          <h2 className="panel__titulo">Vistas por día</h2>
          <span className="t-small">máximo {max.toLocaleString('es-CO')}</span>
        </div>
        <div className="panel__cuerpo">
          {/* Con sesenta días las columnas se pisan: se aprieta la separación
              en vez de recortar la serie, que es lo que se viene a ver. */}
          <div className="barras" style={{ gap: serie.length > 20 ? 3 : 12 }}>
            {serie.map((s, i) => (
              <div className="barras__col" key={s.periodo}>
                <div
                  className="barras__barra"
                  style={{ height: `${(s.total / max) * 100}%` }}
                  role="img"
                  aria-label={`${s.etiqueta}: ${s.total} vistas`}
                />
                <span className="barras__label">{i % cada === 0 ? s.etiqueta : ''}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

function Ranking({ titulo, filas, vacio }) {
  const max = Math.max(...filas.map((f) => f.vistas), 1)
  return (
    <div className="panel">
      <div className="panel__head">
        <h2 className="panel__titulo">{titulo}</h2>
      </div>
      <div className="panel__cuerpo">
        {filas.length ? (
          <div className="ranking">
            {filas.map((f, i) => (
              <div className="ranking__fila" key={f.id}>
                <span className="ranking__n">{String(i + 1).padStart(2, '0')}</span>
                <span>
                  <span className="tabla__principal">{f.nombre}</span>
                  <span className="ranking__barra">
                    <span
                      className="ranking__relleno"
                      style={{ width: `${(f.vistas / max) * 100}%` }}
                    />
                  </span>
                  {f.tiempoPromedio ? (
                    <span className="tabla__nota">{f.tiempoPromedio} de media en la ficha</span>
                  ) : null}
                </span>
                <span className="t-small">{f.vistas.toLocaleString('es-CO')}</span>
              </div>
            ))}
          </div>
        ) : (
          <p className="t-small">{vacio}</p>
        )}
      </div>
    </div>
  )
}

function Reparto({ titulo, filas, vacio }) {
  return (
    <div className="panel">
      <div className="panel__head">
        <h2 className="panel__titulo">{titulo}</h2>
      </div>
      <div className="panel__cuerpo">
        {filas.length ? (
          <div className="ranking">
            {filas.map((f) => (
              <div className="ranking__fila" key={f.valor} style={{ gridTemplateColumns: '1fr auto' }}>
                <span>
                  <span className="tabla__principal">{etiquetar(f.valor)}</span>
                  <span className="ranking__barra">
                    <span className="ranking__relleno" style={{ width: `${f.porcentaje}%` }} />
                  </span>
                </span>
                <span className="t-small">{f.porcentaje} %</span>
              </div>
            ))}
          </div>
        ) : (
          <p className="t-small">{vacio}</p>
        )}
      </div>
    </div>
  )
}

/** Los dispositivos llegan como enumerado del esquema; las ciudades, ya legibles. */
const DISPOSITIVOS = { MOVIL: 'Móvil', ESCRITORIO: 'Escritorio', TABLETA: 'Tableta' }
const etiquetar = (valor) => DISPOSITIVOS[valor] ?? valor
