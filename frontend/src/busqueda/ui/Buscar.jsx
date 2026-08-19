import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'

import ImageSlot from '@/compartido/ui/ImageSlot.jsx'
import Icon from '@/compartido/ui/Icon.jsx'
import useConsulta from '@/compartido/datos/useConsulta.js'
import useDebounce from '@/compartido/datos/useDebounce.js'
import useSeo, { seoDePagina } from '@/compartido/datos/useSeo.js'
import { EsqueletoTarjetas, Pildora } from '@/estados/ui/Esqueleto.jsx'
import ErrorCarga from '@/estados/ui/ErrorCarga.jsx'
import {
  buscar,
  populares,
  recientes,
  recordar,
  olvidarRecientes,
  TIPOS,
  MINIMO_SUGERENCIA,
} from '../datos/busqueda.js'
import '../estilos/buscar.css'

/**
 * 13 Búsqueda.
 *
 * El término y el tipo viven en la URL: un resultado que vale la pena se
 * comparte por enlace, y volver atrás desde una ficha tiene que devolver la
 * misma búsqueda, no una caja vacía.
 */
export default function Buscar() {
  const [parametros, setParametros] = useSearchParams()

  const q = parametros.get('q') ?? ''
  const tipo = parametros.get('tipo') ?? 'todo'
  const pagina = Number(parametros.get('pagina') ?? 1)

  const [texto, setTexto] = useState(q)
  const consultaDebounced = useDebounce(texto)
  const [historial, setHistorial] = useState(recientes)

  useSeo(
    useMemo(
      () =>
        seoDePagina({
          titulo: q ? `Resultados para «${q}»` : 'Buscar en el portal',
          descripcion:
            'Busca sitios, recorridos y eventos de Itagüí en un solo lugar, con filtros por tipo.',
          ruta: '/buscar',
          /// Una página de resultados no aporta nada a un índice: cambia con
          /// cada término y duplica el contenido de las fichas.
          indexable: false,
        }),
      [q],
    ),
  )

  // El texto tecleado va a la URL con retardo; la URL es la única fuente de la
  // consulta. Se reemplaza la entrada del historial en vez de apilarla para que
  // «atrás» no obligue a deshacer letra por letra.
  useEffect(() => {
    if (consultaDebounced === q) return
    const siguientes = new URLSearchParams(parametros)
    if (consultaDebounced) siguientes.set('q', consultaDebounced)
    else siguientes.delete('q')
    siguientes.delete('pagina')
    setParametros(siguientes, { replace: true })
  }, [consultaDebounced]) // eslint-disable-line react-hooks/exhaustive-deps

  const resultados = useConsulta(
    useCallback((senal) => buscar({ q, tipo, pagina }, senal), [q, tipo, pagina]),
    [q, tipo, pagina],
  )

  const masBuscados = useConsulta(populares, [], { activo: !q })

  /// Solo se recuerda lo que dio resultados: guardar errores de tecleo estorba.
  useEffect(() => {
    if (q.length >= MINIMO_SUGERENCIA && resultados.datos?.datos?.length) {
      setHistorial(recordar(q))
    }
  }, [q, resultados.datos])

  const cambiar = (clave, valor) => {
    const siguientes = new URLSearchParams(parametros)
    if (valor === null || valor === undefined || valor === '') siguientes.delete(clave)
    else siguientes.set(clave, String(valor))
    if (clave !== 'pagina') siguientes.delete('pagina')
    setParametros(siguientes)
  }

  const lista = resultados.datos?.datos ?? []
  const resumen = resultados.datos?.resumen
  const paginacion = resultados.datos?.paginacion
  const relacionadas = resultados.datos?.relacionadas ?? []

  const conteoDe = (t) => {
    if (!resumen) return null
    if (!t.clave) return resumen.sitios + resumen.recorridos + resumen.eventos
    return resumen[t.clave]
  }

  return (
    <div className="page">
      <section className="shell page-head">
        <p className="t-eyebrow" style={{ marginBottom: 14 }}>
          Búsqueda
        </p>
        <h1 className="t-h1" style={{ maxWidth: '18ch' }}>
          Busca en todo el portal
        </h1>

        <div className="buscarBarra">
          <Icon name="search" size={22} style={{ color: 'var(--muted)', flex: '0 0 auto' }} />
          <input
            type="search"
            autoFocus
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            placeholder="Sitios, eventos, recorridos…"
            aria-label="Buscar en el portal"
          />
          <Pildora texto="Buscando…" visible={resultados.refrescando} />
          {texto ? (
            <button
              type="button"
              className="iconoBtn"
              aria-label="Limpiar búsqueda"
              onClick={() => setTexto('')}
            >
              <Icon name="close" size={16} stroke={2} />
            </button>
          ) : null}
        </div>

        <div className="tabs">
          {TIPOS.map((t) => {
            const n = conteoDe(t)
            return (
              <button
                key={t.valor}
                type="button"
                className={`tab ${tipo === t.valor ? 'is-activo' : ''}`}
                aria-pressed={tipo === t.valor}
                onClick={() => cambiar('tipo', t.valor === 'todo' ? null : t.valor)}
              >
                {t.texto}
                {n === null ? null : <span className="tab__n">{n}</span>}
              </button>
            )
          })}
        </div>
      </section>

      <section className="shell" aria-busy={resultados.cargando} style={{ paddingTop: 32 }}>
        {resultados.error ? (
          <ErrorCarga error={resultados.error} recargar={resultados.recargar} />
        ) : resultados.cargando ? (
          <EsqueletoTarjetas cantidad={4} columnas={1} alto={150} />
        ) : lista.length ? (
          <>
            <p className="t-small buscar__conteo">
              {paginacion?.total === 1
                ? '1 resultado'
                : `${paginacion?.total ?? lista.length} resultados`}
              {q ? ` para «${q}»` : ''}
            </p>

            <div
              className={`stack transicion ${resultados.refrescando ? 'transicion--fuera' : ''}`}
              style={{ gap: 14 }}
            >
              {lista.map((r) => (
                <Link key={`${r.tipo}-${r.slug}`} to={r.ruta} className="hc resultado">
                  <div className="resultado__foto">
                    <div className="hi" style={{ position: 'absolute', inset: 0 }}>
                      <ImageSlot
                        src={r.imagen?.miniatura ?? r.imagen?.url}
                        alt={r.imagen?.alt}
                        placeholder={`Foto: ${r.titulo}`}
                      />
                    </div>
                  </div>
                  <div>
                    <p className="t-eyebrow" style={{ fontSize: 13, marginBottom: 6 }}>
                      {r.categoria?.nombre ?? etiquetaDeTipo(r.tipo)}
                      {r.detalle ? ` · ${r.detalle}` : ''}
                    </p>
                    <h2 className="resultado__titulo">{r.titulo}</h2>
                    <p className="t-small" style={{ maxWidth: '70ch' }}>
                      {r.resumen}
                    </p>
                  </div>
                  <Icon name="arrowRight" size={20} stroke={1.8} style={{ color: 'var(--blue)' }} />
                </Link>
              ))}
            </div>

            {paginacion && paginacion.totalPaginas > 1 ? (
              <nav className="paginacion" aria-label="Páginas de resultados">
                <button
                  type="button"
                  className="btn btn--ghost btn--sm"
                  disabled={pagina <= 1}
                  onClick={() => cambiar('pagina', pagina - 1)}
                >
                  Anterior
                </button>
                <span className="t-small">
                  Página {paginacion.pagina} de {paginacion.totalPaginas}
                </span>
                <button
                  type="button"
                  className="btn btn--ghost btn--sm"
                  disabled={pagina >= paginacion.totalPaginas}
                  onClick={() => cambiar('pagina', pagina + 1)}
                >
                  Siguiente
                </button>
              </nav>
            ) : null}
          </>
        ) : q ? (
          // Sin coincidencias: hay término pero nada lo cumple. Se ofrecen los
          // términos relacionados que devuelve el servidor antes que un callejón.
          <div className="vacio">
            <Icon name="search" size={72} stroke={1} style={{ color: 'var(--blue)' }} />
            <p className="vacio__titulo">Nada coincide con «{q}»</p>
            <p className="t-small" style={{ fontSize: 16 }}>
              {tipo === 'todo'
                ? 'Prueba con menos palabras o revisa el mapa del sitio.'
                : 'Puede que sí haya resultados en otra pestaña.'}
            </p>
            <div className="vacio__acciones">
              {tipo !== 'todo' ? (
                <button
                  type="button"
                  className="btn btn--green"
                  onClick={() => cambiar('tipo', null)}
                >
                  Buscar en todo
                </button>
              ) : null}
              <Link to="/mapa-del-sitio" className="btn btn--ghost">
                Ver el mapa del sitio
              </Link>
            </div>
            {relacionadas.length ? (
              <div className="buscar__sugerencias">
                <p className="t-small">Quizá quisiste decir:</p>
                <div className="chips" style={{ justifyContent: 'center' }}>
                  {relacionadas.map((t) => (
                    <button
                      key={t.termino}
                      type="button"
                      className="chip"
                      onClick={() => setTexto(t.termino)}
                    >
                      {t.termino}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        ) : (
          // Sin término todavía: la vista existe antes de escribir nada, así que
          // se llena con lo reciente de esta persona y lo más buscado del portal.
          <Puntos
            historial={historial}
            populares={masBuscados.datos?.datos ?? []}
            cargandoPopulares={masBuscados.cargando}
            onElegir={setTexto}
            onOlvidar={() => setHistorial(olvidarRecientes())}
          />
        )}
      </section>
    </div>
  )
}

const ETIQUETAS = { sitio: 'Sitio', recorrido: 'Recorrido', evento: 'Evento' }
const etiquetaDeTipo = (tipo) => ETIQUETAS[tipo] ?? 'Resultado'

/** Punto de partida del buscador cuando aún no se ha escrito nada. */
function Puntos({ historial, populares, cargandoPopulares, onElegir, onOlvidar }) {
  return (
    <div className="buscar__inicio">
      {historial.length ? (
        <div>
          <div className="buscar__inicioHead">
            <p className="t-eyebrow">Tus búsquedas recientes</p>
            <button type="button" className="linkPlano" onClick={onOlvidar}>
              Borrar
            </button>
          </div>
          <div className="chips">
            {historial.map((t) => (
              <button key={t} type="button" className="chip" onClick={() => onElegir(t)}>
                <Icon name="clock" size={15} stroke={1.6} />
                {t}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      <div>
        <p className="t-eyebrow" style={{ marginBottom: 14 }}>
          Lo más buscado en el portal
        </p>
        {cargandoPopulares ? (
          <Pildora texto="Cargando…" visible />
        ) : populares.length ? (
          <div className="chips">
            {populares.map((p) => (
              <button
                key={p.termino}
                type="button"
                className="chip"
                onClick={() => onElegir(p.termino)}
              >
                <Icon name="trendingUp" size={15} stroke={1.6} />
                {p.termino}
              </button>
            ))}
          </div>
        ) : (
          <p className="t-small">Todavía no hay suficientes búsquedas para armar un ranking.</p>
        )}
      </div>
    </div>
  )
}
