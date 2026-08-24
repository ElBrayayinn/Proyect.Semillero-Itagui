import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'

import Icon from '@/compartido/ui/Icon.jsx'
import Mapa, { ControlesZoom, MarcadorSitio, MarcadorDestino, EncuadrarPuntos } from '@/compartido/ui/Mapa.jsx'
import useConsulta from '@/compartido/datos/useConsulta.js'
import useSeo, { seoDePagina } from '@/compartido/datos/useSeo.js'
import { Bloque } from '@/estados/ui/Esqueleto.jsx'
import ErrorCarga from '@/estados/ui/ErrorCarga.jsx'
import { sitiosDelMapa, listarCategorias, normalizar, TODAS } from '../datos/sitios.js'
import '../estilos/mapa-sitios.css'

/**
 * 04 Mapa de sitios.
 *
 * Mapa real (Leaflet + teselas de CARTO, ver `@/compartido/ui/Mapa.jsx`):
 * tiles reales, zoom/pan reales, pines por latitud y longitud reales. Antes
 * era un lienzo esquemático dibujado a mano (ver RECOMENDACION-MAPAS.md).
 */
export default function MapaSitios() {
  const [parametros, setParametros] = useSearchParams()
  const categoria = parametros.get('categoria') ?? TODAS.slug

  // Los 840px de alto del mapa son la medida pensada para el layout de dos
  // columnas de escritorio; en una pantalla angosta, apilado bajo el panel de
  // resultados, esa misma altura vuelve la página un desplazamiento eterno.
  const [altoMapa, setAltoMapa] = useState(840)
  useEffect(() => {
    const medio = window.matchMedia('(max-width: 1080px)')
    const ajustar = () => setAltoMapa(medio.matches ? 420 : 840)
    ajustar()
    medio.addEventListener('change', ajustar)
    return () => medio.removeEventListener('change', ajustar)
  }, [])

  /// Sin retardo: con la capa ya en memoria, filtrar cuesta menos que esperar.
  const [consulta, setConsulta] = useState('')
  const [elegido, setElegido] = useState(null)

  // Puente desde el Explorador: `TileSitio` enlaza a `/mapa?sitio=<slug>` para
  // saltar de la tarjeta al pin sin perder de vista cuál era el sitio.
  const sitioPreseleccionado = parametros.get('sitio')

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

  /// Al cambiar el filtro el sitio elegido puede haber desaparecido del mapa.
  useEffect(() => {
    if (elegido && !sitios.some((s) => s.slug === elegido)) setElegido(null)
  }, [sitios, elegido])

  /// Preselección que llega por URL: solo se aplica una vez, cuando el
  /// inventario del mapa ya está en memoria y el slug existe de verdad.
  useEffect(() => {
    if (!sitioPreseleccionado || !todos.length) return
    if (todos.some((s) => s.slug === sitioPreseleccionado)) setElegido(sitioPreseleccionado)
  }, [sitioPreseleccionado, todos])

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
                style={c.color ? { '--chip-color': c.color } : undefined}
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

        <Mapa
          alto={altoMapa}
          centro={cartografia?.centro ?? { lat: 6.1719, lng: -75.6115 }}
          zoom={cartografia?.zoom ?? 14}
          cartografia={cartografia}
        >
          {/* Encuadra los resultados visibles: con un mapa real (a diferencia
              del plano esquemático) recomponer la vista al filtrar es un
              acompañamiento de cámara, no un salto discontinuo. */}
          <EncuadrarPuntos puntos={sitios} />

          {sitios.map((s) =>
            s.slug === elegido ? (
              <MarcadorDestino key={s.slug} punto={s}>
                <span className="plano__globo">
                  <Link to={`/sitios/${s.slug}`} className="plano__globoTitulo">
                    {s.nombre}
                  </Link>
                  <span className="plano__globoNota">{s.comuna}</span>
                  <Link to={`/sitios/${s.slug}`} className="plano__globoEnlace">
                    Ver ficha completa
                    <Icon name="arrowUpRight" size={13} stroke={2} />
                  </Link>
                </span>
              </MarcadorDestino>
            ) : (
              <MarcadorSitio key={s.slug} sitio={s} onClick={() => setElegido(s.slug)} />
            ),
          )}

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
        </Mapa>
      </section>
    </div>
  )
}
