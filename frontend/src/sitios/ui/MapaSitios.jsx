import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'

import Icon from '@/compartido/ui/Icon.jsx'
import Plano, { ControlesZoom, VIAS_MAPA, MANZANAS_MAPA } from '@/compartido/ui/Plano.jsx'
import useConsulta from '@/compartido/datos/useConsulta.js'
import useSeo, { seoDePagina } from '@/compartido/datos/useSeo.js'
import { encuadreDe, proyectar } from '@/compartido/datos/proyeccion.js'
import { Bloque } from '@/estados/ui/Esqueleto.jsx'
import ErrorCarga from '@/estados/ui/ErrorCarga.jsx'
import { sitiosDelMapa, listarCategorias, normalizar, TODAS } from '../datos/sitios.js'
import '../estilos/mapa-sitios.css'

/**
 * 04 Mapa de sitios.
 *
 * El plano sigue siendo el lienzo esquemático del diseño, pero las chinchetas
 * ya no son adorno: cada una es un sitio publicado, colocado por su latitud y
 * longitud reales. La proyección la hace `@/compartido/datos/proyeccion.js`.
 */
export default function MapaSitios() {
  const [parametros, setParametros] = useSearchParams()
  const categoria = parametros.get('categoria') ?? TODAS.slug

  /// Sin retardo: con la capa ya en memoria, filtrar cuesta menos que esperar.
  const [consulta, setConsulta] = useState('')
  const [elegido, setElegido] = useState(null)

  useSeo(
    useMemo(
      () =>
        seoDePagina({
          titulo: 'Mapa de Itagüí',
          descripcion:
            'Todos los sitios turísticos de Itagüí sobre el plano municipal, filtrados por categoría.',
          ruta: '/mapa',
        }),
      [],
    ),
  )

  const categorias = useConsulta(listarCategorias, [])
  const mapa = useConsulta(sitiosDelMapa, [])

  const todos = useMemo(() => mapa.datos?.datos ?? [], [mapa.datos])

  const sitios = useMemo(() => {
    const termino = normalizar(consulta)
    return todos.filter(
      (s) =>
        (categoria === TODAS.slug || s.categoria === categoria) &&
        (!termino || normalizar(`${s.nombre} ${s.comuna}`).includes(termino)),
    )
  }, [todos, categoria, consulta])

  // El encuadre se calcula sobre la capa entera, no sobre lo filtrado: si se
  // recalculara con cada filtro, las chinchetas saltarían de sitio al cambiar
  // de categoría y el plano dejaría de ser un mapa para volverse un gráfico.
  const encuadre = useMemo(() => encuadreDe(todos), [todos])

  /// Al cambiar el filtro el sitio elegido puede haber desaparecido del mapa.
  useEffect(() => {
    if (elegido && !sitios.some((s) => s.slug === elegido)) setElegido(null)
  }, [sitios, elegido])

  const cambiarCategoria = (slug) => {
    const siguientes = new URLSearchParams(parametros)
    if (slug === TODAS.slug) siguientes.delete('categoria')
    else siguientes.set('categoria', slug)
    setParametros(siguientes)
  }

  // Las convenciones son las categorías presentes en el mapa, con el color que
  // cada una tiene en la base. Una leyenda escrita a mano mentiría en cuanto
  // alguien creara una categoría nueva desde el panel.
  const convenciones = useMemo(() => {
    const vistas = new Map()
    for (const s of sitios) {
      if (s.categoria && !vistas.has(s.categoria)) {
        vistas.set(s.categoria, { slug: s.categoria, color: s.color, icono: s.icono })
      }
    }
    const nombres = new Map((categorias.datos ?? []).map((c) => [c.slug, c.nombre]))
    return [...vistas.values()].map((c) => ({ ...c, nombre: nombres.get(c.slug) ?? c.slug }))
  }, [sitios, categorias.datos])

  const cartografia = mapa.datos?.cartografia
  const opciones = [TODAS, ...(categorias.datos ?? [])]

  return (
    <div className="page mapaPage">
      <section className="mapaPage__inner">
        <aside className="mapaPanel">
          <h1 className="mapaPanel__titulo">Mapa de Itagüí</h1>
          <p className="t-small" style={{ marginBottom: 20 }}>
            {mapa.cargando ? 'Cargando el plano municipal…' : `${sitios.length} sitios sobre el plano municipal.`}
          </p>

          <div className="mapaPanel__buscador">
            <Icon name="search" size={18} style={{ color: 'var(--muted)', flex: '0 0 auto' }} />
            <input
              type="search"
              value={consulta}
              onChange={(e) => setConsulta(e.target.value)}
              placeholder="Buscar en el mapa…"
              aria-label="Buscar en el mapa"
            />
          </div>

          <div className="chips" style={{ gap: 6, marginBottom: 22 }}>
            {opciones.map((c) => (
              <button
                key={c.slug}
                type="button"
                className={`chip chip--plano ${categoria === c.slug ? 'is-activo' : ''}`}
                aria-pressed={categoria === c.slug}
                onClick={() => cambiarCategoria(c.slug)}
              >
                {c.nombre}
              </button>
            ))}
          </div>

          <p className="mapaPanel__rotulo">
            {consulta ? 'Coincidencias' : 'En el mapa'} · {sitios.length}
          </p>

          <div className="mapaPanel__lista" aria-busy={mapa.cargando}>
            {mapa.error ? (
              <ErrorCarga error={mapa.error} recargar={mapa.recargar} compacto />
            ) : mapa.cargando ? (
              Array.from({ length: 6 }, (_, i) => <Bloque key={i} alto={88} radio={14} />)
            ) : sitios.length ? (
              sitios.map((s) => (
                <button
                  key={s.slug}
                  type="button"
                  className={`mapaItem ${elegido === s.slug ? 'is-activo' : ''}`}
                  aria-pressed={elegido === s.slug}
                  onClick={() => setElegido(s.slug)}
                >
                  <span className="mapaItem__miniatura" style={{ background: s.color }}>
                    <Icon name={s.icono} size={22} stroke={1.4} />
                  </span>
                  <span className="mapaItem__texto">
                    <span className="mapaItem__nombre">{s.nombre}</span>
                    <span className="mapaItem__meta">{s.comuna}</span>
                    <span className={`mapaItem__estado ${s.entradaLibre ? 'is-abierto' : ''}`}>
                      {s.entradaLibre ? 'Entrada libre' : 'Entrada con costo'}
                    </span>
                  </span>
                </button>
              ))
            ) : (
              <p className="t-small">
                {consulta
                  ? `Ningún sitio del mapa coincide con «${consulta}».`
                  : 'Todavía no hay sitios publicados con coordenadas en esta categoría.'}
              </p>
            )}
          </div>
        </aside>

        <Plano alto={840} vias={VIAS_MAPA} manzanas={MANZANAS_MAPA}>
          {sitios.map((s) => {
            const posicion = proyectar(s, encuadre)
            if (!posicion) return null

            /// El elegido se dibuja como chincheta con globo; el resto, como punto.
            if (s.slug === elegido) {
              return (
                <div className="plano__pin" style={posicion} key={s.slug}>
                  <span className="plano__globo">
                    <Link to={`/sitios/${s.slug}`} className="plano__globoTitulo">
                      {s.nombre}
                    </Link>
                    <span className="plano__globoNota">{s.comuna}</span>
                  </span>
                  <span className="plano__pinPunto" style={{ background: s.color }}>
                    <Icon name="pin" size={22} stroke={2} />
                  </span>
                </div>
              )
            }

            return (
              <button
                key={s.slug}
                type="button"
                className="plano__marca"
                style={{ ...posicion, borderColor: s.color, color: s.color }}
                aria-label={`${s.nombre}, ${s.comuna}`}
                onClick={() => setElegido(s.slug)}
              >
                <Icon name={s.icono} size={14} stroke={2} />
              </button>
            )
          })}

          <ControlesZoom conUbicacion />

          {convenciones.length ? (
            <div className="plano__tarjeta">
              <p className="mapaPanel__rotulo" style={{ marginBottom: 12 }}>
                Convenciones
              </p>
              <div className="convenciones">
                {convenciones.map((c) => (
                  <span key={c.slug} className="convencion">
                    <span className="convencion__punto" style={{ background: c.color }} />
                    {c.nombre}
                  </span>
                ))}
              </div>
            </div>
          ) : null}

          {/* La atribución de la cartografía no es decorativa: la licencia del
              IGAC obliga a mostrarla junto al plano. */}
          {cartografia?.atribucion ? (
            <div className="plano__escala">{cartografia.atribucion}</div>
          ) : null}
        </Plano>
      </section>
    </div>
  )
}
