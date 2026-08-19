import { useCallback, useState } from 'react'
import { Link } from 'react-router-dom'

import ImageSlot from '@/compartido/ui/ImageSlot.jsx'
import Icon from '@/compartido/ui/Icon.jsx'
import Estrellas from '@/compartido/ui/Estrellas.jsx'
import Desplegable from '@/compartido/ui/Desplegable.jsx'
import api from '@/compartido/datos/api.js'
import useConsulta from '@/compartido/datos/useConsulta.js'
import useAccion from '@/compartido/datos/useAccion.js'
import { Bloque, Girador } from '@/estados/ui/Esqueleto.jsx'
import ErrorCarga from '@/estados/ui/ErrorCarga.jsx'
import {
  listarResenas,
  moderarResena,
  listarAportes,
  aprobarAporte,
  rechazarAporte,
  listarFotosCategorias,
  ESTADOS_RESENA,
  ESTADOS_APORTE,
  marcaDeModeracion,
} from '../datos/panel.js'
import '../estilos/panel.css'

/**
 * 38 Moderación — reseñas de visitantes y fotografías ciudadanas.
 *
 * Las dos cosas son contenido de terceros que se publicaría bajo el nombre del
 * municipio, así que comparten pantalla y comparten regla: nada sale sin que
 * alguien lo mire. La pestaña abre en «pendientes» porque lo ya resuelto no
 * necesita atención.
 */
export default function Moderacion() {
  const [pestana, setPestana] = useState('resenas')

  return (
    <div className="pnl">
      <div className="pnl__head">
        <div>
          <h1 className="pnl__titulo">Moderación</h1>
          <p className="pnl__bajada">
            Opiniones y fotografías enviadas por visitantes. Nada se publica sin revisión, y cada
            decisión queda en la bitácora con su autor.
          </p>
        </div>
      </div>

      <div className="toolbar">
        <div className="chips">
          {[
            { id: 'resenas', texto: 'Reseñas' },
            { id: 'aportes', texto: 'Fotografías ciudadanas' },
          ].map((p) => (
            <button
              key={p.id}
              type="button"
              className={`chip chip--plano ${pestana === p.id ? 'is-activo' : ''}`}
              aria-pressed={pestana === p.id}
              onClick={() => setPestana(p.id)}
            >
              {p.texto}
            </button>
          ))}
        </div>
      </div>

      {pestana === 'resenas' ? <Resenas /> : <Aportes />}
    </div>
  )
}

function Resenas() {
  const ESTADOS = ESTADOS_RESENA
  const [estado, setEstado] = useState('PENDIENTE')
  const [pagina, setPagina] = useState(1)

  const consulta = useConsulta(
    useCallback((senal) => listarResenas({ estado, pagina, limite: 20 }, senal), [estado, pagina]),
    [estado, pagina],
  )

  const moderacion = useAccion(moderarResena)

  const filas = consulta.datos?.datos ?? []
  const conteos = consulta.datos?.conteos ?? {}
  const paginacion = consulta.datos?.paginacion

  if (consulta.error) {
    return <ErrorCarga error={consulta.error} recargar={consulta.recargar} />
  }

  const decidir = async (id, nuevo) => {
    if (await moderacion.ejecutar(id, nuevo)) consulta.recargar()
  }

  return (
    <>
      <div className="chips" style={{ marginBottom: 20 }}>
        {ESTADOS.map((e) => (
          <button
            key={e.valor}
            type="button"
            className={`chip chip--plano ${estado === e.valor ? 'is-activo' : ''}`}
            aria-pressed={estado === e.valor}
            onClick={() => {
              setEstado(e.valor)
              setPagina(1)
            }}
          >
            {e.texto}
            {conteos[e.valor] ? ` · ${conteos[e.valor]}` : ''}
          </button>
        ))}
      </div>

      {moderacion.error ? (
        <p className="pnl__aviso" role="alert">
          <Icon name="alert" size={17} stroke={1.7} />
          {moderacion.error.message}
        </p>
      ) : null}

      <div className="panel" aria-busy={consulta.cargando}>
        {consulta.cargando ? (
          <div className="panel__cuerpo">
            <Bloque alto={280} radio={12} />
          </div>
        ) : filas.length ? (
          <div className="tablaWrap">
            <table className="tabla">
              <thead>
                <tr>
                  <th>Opinión</th>
                  <th>Sitio</th>
                  <th>Estado</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {filas.map((r) => (
                  <tr key={r.id}>
                    <td>
                      <span className="row" style={{ gap: 10, marginBottom: 4 }}>
                        <Estrellas valor={r.calificacion} size={14} />
                        <span className="tabla__principal">{r.nombre}</span>
                      </span>
                      <span className="t-small" style={{ display: 'block', maxWidth: '60ch' }}>
                        {r.comentario}
                      </span>
                    </td>
                    <td className="t-small">
                      <Link to={`/sitios/${r.sitio?.slug}`}>{r.sitio?.nombre}</Link>
                      <span className="tabla__nota">{fecha(r.fecha)}</span>
                    </td>
                    <td>
                      <span className={`badge badge--${marcaDeModeracion(ESTADOS, r.estado).tono}`}>
                        {marcaDeModeracion(ESTADOS, r.estado).texto}
                      </span>
                    </td>
                    <td className="tabla__acciones">
                      {r.estado !== 'APROBADA' ? (
                        <button
                          type="button"
                          className="btn btn--green btn--sm"
                          onClick={() => decidir(r.id, 'APROBADA')}
                          disabled={moderacion.enCurso}
                        >
                          Aprobar
                        </button>
                      ) : null}
                      {r.estado !== 'RECHAZADA' ? (
                        <button
                          type="button"
                          className="btn btn--ghost btn--sm"
                          style={{ color: '#b42318' }}
                          onClick={() => decidir(r.id, 'RECHAZADA')}
                          disabled={moderacion.enCurso}
                        >
                          Rechazar
                        </button>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="panel__cuerpo">
            <p className="t-small">No hay reseñas en ese estado.</p>
          </div>
        )}

        {paginacion && paginacion.totalPaginas > 1 ? (
          <Paginacion pagina={pagina} paginacion={paginacion} setPagina={setPagina} />
        ) : null}
      </div>
    </>
  )
}

function Aportes() {
  const ESTADOS = ESTADOS_APORTE
  const [estado, setEstado] = useState('PENDIENTE')
  const [pagina, setPagina] = useState(1)

  const consulta = useConsulta(
    useCallback((senal) => listarAportes({ estado, pagina, limite: 10 }, senal), [estado, pagina]),
    [estado, pagina],
  )

  /// Las categorías son las que ya existen en la galería: inventar una nueva
  /// aquí crearía una pestaña pública con una sola foto.
  const categorias = useConsulta(listarFotosCategorias, [])

  const aprobacion = useAccion(aprobarAporte)
  const rechazo = useAccion(rechazarAporte)

  const filas = consulta.datos?.datos ?? []
  const conteos = consulta.datos?.conteos ?? {}
  const paginacion = consulta.datos?.paginacion

  if (consulta.error) {
    return <ErrorCarga error={consulta.error} recargar={consulta.recargar} />
  }

  const error = aprobacion.error ?? rechazo.error

  return (
    <>
      <div className="chips" style={{ marginBottom: 20 }}>
        {ESTADOS.map((e) => (
          <button
            key={e.valor}
            type="button"
            className={`chip chip--plano ${estado === e.valor ? 'is-activo' : ''}`}
            aria-pressed={estado === e.valor}
            onClick={() => {
              setEstado(e.valor)
              setPagina(1)
            }}
          >
            {e.texto}
            {conteos[e.valor] ? ` · ${conteos[e.valor]}` : ''}
          </button>
        ))}
      </div>

      {error ? (
        <p className="pnl__aviso" role="alert">
          <Icon name="alert" size={17} stroke={1.7} />
          {error.message}
        </p>
      ) : null}

      {consulta.cargando ? (
        <Bloque alto={340} radio={18} />
      ) : filas.length ? (
        <div className="stack" style={{ gap: 24 }}>
          {filas.map((a) => (
            <Aporte
              key={a.id}
              aporte={a}
              categorias={categorias.datos ?? []}
              aprobacion={aprobacion}
              rechazo={rechazo}
              alDecidir={consulta.recargar}
            />
          ))}
        </div>
      ) : (
        <div className="panel">
          <div className="panel__cuerpo">
            <p className="t-small">No hay envíos en ese estado.</p>
          </div>
        </div>
      )}

      {paginacion && paginacion.totalPaginas > 1 ? (
        <div className="panel" style={{ marginTop: 20 }}>
          <Paginacion pagina={pagina} paginacion={paginacion} setPagina={setPagina} />
        </div>
      ) : null}
    </>
  )
}

function Aporte({ aporte, categorias, aprobacion, rechazo, alDecidir }) {
  const [categoria, setCategoria] = useState('')
  const [elegidas, setElegidas] = useState(() => aporte.fotografias.map((f) => f.id))
  const [motivo, setMotivo] = useState('')
  const [rechazando, setRechazando] = useState(false)

  const pendiente = aporte.estado === 'PENDIENTE'

  const alternar = (id) =>
    setElegidas((e) => (e.includes(id) ? e.filter((x) => x !== id) : [...e, id]))

  const aprobar = async () => {
    const respuesta = await aprobacion.ejecutar(aporte.id, {
      categoriaGaleria: categoria,
      mediaIds: elegidas,
      credito: aporte.autor,
    })
    if (respuesta) alDecidir()
  }

  const rechazar = async () => {
    if (await rechazo.ejecutar(aporte.id, motivo || undefined)) alDecidir()
  }

  return (
    <div className="panel">
      <div className="panel__head">
        <h2 className="panel__titulo">{aporte.autor}</h2>
        <span className={`badge badge--${marcaDeModeracion(ESTADOS_APORTE, aporte.estado).tono}`}>
          {marcaDeModeracion(ESTADOS_APORTE, aporte.estado).texto}
        </span>
      </div>
      <div className="panel__cuerpo">
        <p className="t-small" style={{ marginBottom: 6 }}>
          {aporte.correo} · recibido el {fecha(aporte.recibidoEl)}
        </p>
        {aporte.mensaje ? (
          <p className="t-body" style={{ color: 'var(--ink)', marginBottom: 18 }}>
            {aporte.mensaje}
          </p>
        ) : null}

        <div className="medios" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
          {aporte.fotografias.map((f) => (
            <button
              type="button"
              className="medio"
              key={f.id}
              onClick={() => (pendiente ? alternar(f.id) : null)}
              style={{ opacity: !pendiente || elegidas.includes(f.id) ? 1 : 0.35 }}
              aria-pressed={elegidas.includes(f.id)}
              title={pendiente ? 'Marcar o desmarcar para publicar' : undefined}
            >
              <ImageSlot src={api.archivo(f.miniatura ?? f.url)} placeholder={f.nombreArchivo} />
              <span className="medio__pie">
                {f.nombreArchivo}
                <br />
                <span style={{ opacity: 0.7 }}>
                  {f.publicada ? 'Publicada' : pendiente && elegidas.includes(f.id) ? 'Se publica' : 'No se publica'}
                </span>
              </span>
            </button>
          ))}
        </div>

        {pendiente ? (
          <div className="stack" style={{ gap: 16, marginTop: 22 }}>
            <label className="campo" style={{ maxWidth: 340 }}>
              <span className="campo__label">Categoría de la galería</span>
              <Desplegable
                aria="Categoría de la galería"
                valor={categoria}
                marcador="Elige una categoría"
                opciones={categorias.map((c) => ({
                  valor: c.categoria,
                  texto: c.categoria,
                  nota: `${c.total} ${c.total === 1 ? 'fotografía' : 'fotografías'}`,
                }))}
                alCambiar={setCategoria}
              />
              {aprobacion.detalles?.categoriaGaleria ? (
                <span className="campo__error">{aprobacion.detalles.categoriaGaleria}</span>
              ) : (
                <span className="campo__nota">
                  Sin categoría la fotografía no aparecería en ninguna pestaña de la galería.
                </span>
              )}
            </label>

            {rechazando ? (
              <label className="campo">
                <span className="campo__label">Motivo (se lo enviamos a quien la mandó)</span>
                <textarea
                  value={motivo}
                  onChange={(e) => setMotivo(e.target.value)}
                  style={{ minHeight: 80 }}
                />
              </label>
            ) : null}

            <div className="pnl__acciones">
              {rechazando ? (
                <>
                  <button
                    type="button"
                    className="btn btn--ghost btn--sm"
                    onClick={() => setRechazando(false)}
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    className="btn btn--ghost btn--sm"
                    style={{ color: '#b42318' }}
                    onClick={rechazar}
                    disabled={rechazo.enCurso}
                  >
                    {rechazo.enCurso ? <Girador /> : null}
                    Confirmar rechazo
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    className="btn btn--ghost btn--sm"
                    style={{ color: '#b42318' }}
                    onClick={() => setRechazando(true)}
                  >
                    Rechazar
                  </button>
                  <button
                    type="button"
                    className="btn btn--green btn--sm"
                    onClick={aprobar}
                    disabled={aprobacion.enCurso || !categoria || !elegidas.length}
                  >
                    {aprobacion.enCurso ? <Girador /> : null}
                    Publicar {elegidas.length} de {aporte.fotografias.length}
                  </button>
                </>
              )}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  )
}

function Paginacion({ pagina, paginacion, setPagina }) {
  return (
    <div className="panel__head" style={{ borderBottom: 0, borderTop: '1px solid var(--line)' }}>
      <p className="t-small">
        Página {paginacion.pagina} de {paginacion.totalPaginas} · {paginacion.total} en total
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
  )
}

const fecha = (valor) =>
  valor
    ? new Date(valor).toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric' })
    : '—'
