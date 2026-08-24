import { useCallback, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'

import Icon from '@/compartido/ui/Icon.jsx'
import BannerCta from '@/compartido/ui/BannerCta.jsx'
import useConsulta from '@/compartido/datos/useConsulta.js'
import useDebounce from '@/compartido/datos/useDebounce.js'
import useSeo, { seoDePagina } from '@/compartido/datos/useSeo.js'
import { EsqueletoMosaico, Pildora } from '@/estados/ui/Esqueleto.jsx'
import ErrorCarga from '@/estados/ui/ErrorCarga.jsx'
import TileSitio from './TileSitio.jsx'
import { listarCategorias, listarSitios, tramoDe, TODAS } from '../datos/sitios.js'
import '../estilos/explorador.css'

/**
 * 02 Explorador de sitios.
 *
 * Los filtros viven en la URL (`?categoria=parques&q=ditaires`) y no en el
 * estado del componente. Es lo que pide el diseño y no es un capricho: una
 * búsqueda filtrada se puede compartir por WhatsApp, sobrevive al refresco y el
 * botón «atrás» del navegador deshace el filtro en vez de salirse de la vista.
 *
 * El campo de texto sí guarda estado propio, porque escribir tiene que ser
 * instantáneo; lo que llega a la URL y a la API es su valor con 300 ms de
 * retardo.
 */
export default function Explorador() {
  const [parametros, setParametros] = useSearchParams()
  const categoria = parametros.get('categoria') ?? TODAS.slug
  const pagina = Number(parametros.get('pagina') ?? 1)

  const [texto, setTexto] = useState(parametros.get('q') ?? '')
  const consulta = useDebounce(texto)

  useSeo(
    useMemo(
      () =>
        seoDePagina({
          titulo: 'Todos los sitios de Itagüí',
          descripcion:
            'Parques, patrimonio, cultura, cocina de barrio, miradores y comercio verificados por la Secretaría de Turismo de Itagüí.',
          ruta: '/sitios',
        }),
      [],
    ),
  )

  const categorias = useConsulta(listarCategorias, [])

  const resultado = useConsulta(
    useCallback(
      (senal) => listarSitios({ categoria, q: consulta, pagina, limite: 24 }, senal),
      [categoria, consulta, pagina],
    ),
    [categoria, consulta, pagina],
  )

  /** Cambiar un filtro reinicia la paginación: la página 3 de otra búsqueda no existe. */
  const filtrar = (clave, valor) => {
    const siguientes = new URLSearchParams(parametros)
    if (!valor || valor === TODAS.slug) siguientes.delete(clave)
    else siguientes.set(clave, valor)
    if (clave !== 'pagina') siguientes.delete('pagina')
    setParametros(siguientes, { replace: clave === 'q' })
  }

  const escribir = (valor) => {
    setTexto(valor)
    filtrar('q', valor)
  }

  const sitios = resultado.datos?.datos ?? []
  const total = resultado.datos?.paginacion?.total ?? 0
  const totalPaginas = resultado.datos?.paginacion?.totalPaginas ?? 1
  const filtrando = Boolean(consulta) || categoria !== TODAS.slug

  const opciones = [TODAS, ...(categorias.datos ?? [])]

  if (resultado.error && !sitios.length) {
    return (
      <div className="page">
        <ErrorCarga error={resultado.error} recargar={resultado.recargar} />
      </div>
    )
  }

  return (
    <div className="page">
      <section className="shell page-head">
        <p className="t-eyebrow" style={{ marginBottom: 14 }}>
          Explorador
        </p>
        <div className="cabecera">
          <h1 className="t-h1">Todos los sitios de Itagüí</h1>
          <p className="t-sub" style={{ lineHeight: 1.65, marginBottom: 10 }}>
            Lugares verificados por la Secretaría de Turismo: parques, patrimonio, cocina de barrio,
            miradores y comercio. Filtra por categoría o busca por nombre.
          </p>
        </div>

        <EntradasCategoria
          categorias={categorias.datos}
          cargando={categorias.cargando}
          activa={categoria}
          alElegir={(slug) => filtrar('categoria', slug)}
        />

        <div className="filtros">
          <div className="buscador">
            <Icon name="search" size={19} style={{ color: 'var(--muted)', flex: '0 0 auto' }} />
            <input
              type="search"
              value={texto}
              onChange={(e) => escribir(e.target.value)}
              placeholder="Buscar un sitio…"
              aria-label="Buscar un sitio"
            />
          </div>
          <div className="chips">
            {opciones.map((c) => (
              <button
                key={c.slug}
                type="button"
                className={`chip ${categoria === c.slug ? 'is-activo' : ''}`}
                aria-pressed={categoria === c.slug}
                onClick={() => filtrar('categoria', c.slug)}
                style={c.color ? { '--chip-color': c.color } : undefined}
              >
                {c.nombre}
              </button>
            ))}
          </div>
        </div>

        <p className="sitios__conteo">
          {resultado.cargando ? (
            'Cargando el inventario…'
          ) : (
            <>
              {total} {total === 1 ? 'sitio' : 'sitios'}
              {filtrando ? ' con estos filtros' : ''}
              {/* Mientras se refiltra, lo que hay en pantalla sigue siendo
                  válido: píldora en línea, no esqueleto. */}
              <Pildora
                texto="Buscando sitios…"
                visible={resultado.refrescando}
              />
            </>
          )}
        </p>
      </section>

      <section className="shell" aria-busy={resultado.cargando} style={{ paddingTop: 32 }}>
        {resultado.cargando ? (
          <EsqueletoMosaico cantidad={8} />
        ) : sitios.length ? (
          <div className={`mosaico transicion ${resultado.refrescando ? 'transicion--fuera' : ''}`}>
            {sitios.map((s, i) => {
              const tramo = tramoDe(i)
              return <TileSitio key={s.slug} sitio={s} span={tramo} conIr={tramo.col === 2} />
            })}
          </div>
        ) : filtrando ? (
          <SinResultados consulta={consulta} alLimpiar={() => { setTexto(''); setParametros({}) }} />
        ) : (
          <div className="vacio">
            <Icon name="pin" size={72} stroke={1} style={{ color: 'var(--blue)' }} />
            <p className="vacio__titulo">Todavía no hay sitios publicados</p>
            <p className="t-small" style={{ fontSize: 16 }}>
              La Secretaría de Turismo está cargando el inventario. Vuelve en unos días.
            </p>
          </div>
        )}

        {totalPaginas > 1 && !resultado.cargando ? (
          <nav className="paginacion" aria-label="Páginas de resultados">
            <button
              type="button"
              className="btn btn--ghost"
              disabled={pagina <= 1}
              onClick={() => filtrar('pagina', String(pagina - 1))}
            >
              <Icon name="chevronLeft" size={17} />
              Anterior
            </button>
            <span className="t-small">
              Página {pagina} de {totalPaginas}
            </span>
            <button
              type="button"
              className="btn btn--ghost"
              disabled={pagina >= totalPaginas}
              onClick={() => filtrar('pagina', String(pagina + 1))}
            >
              Siguiente
              <Icon name="chevronRight" size={17} />
            </button>
          </nav>
        ) : null}
      </section>

      <section className="shell section--tight">
        <BannerCta
          titulo="¿Tienes un lugar que debería estar aquí?"
          texto="Comercios, museos y espacios culturales pueden solicitar su inclusión en el inventario turístico municipal."
          accion="Solicitar inclusión"
          to="/registrar"
        />
      </section>
    </div>
  )
}

/**
 * Fila de accesos directos por categoría: la capa de «por dónde empezar» que
 * va antes de la lista filtrable (buscador + chips + mosaico). Toca una
 * tarjeta y aplica el mismo filtro que su chip gemelo — es otra puerta a lo
 * mismo, no un filtro aparte, por eso comparte `filtrar('categoria', slug)`
 * con los chips en vez de llevar su propio estado.
 */
function EntradasCategoria({ categorias, cargando, activa, alElegir }) {
  return (
    <div className="entradas">
      <p className="t-kicker" style={{ marginBottom: 16 }}>
        Explora por categoría
      </p>
      <div className="entradas__grid">
        {cargando
          ? Array.from({ length: 8 }).map((_, i) => (
              <span key={i} className="sk entradas__marcador" aria-hidden="true" />
            ))
          : (categorias ?? []).map((c) => (
              <button
                key={c.slug}
                type="button"
                className={`entrada ${activa === c.slug ? 'is-activo' : ''}`}
                aria-pressed={activa === c.slug}
                onClick={() => alElegir(c.slug)}
                style={c.color ? { '--cat-color': c.color } : undefined}
              >
                <span className="entrada__icono">
                  <Icon name={c.icono} size={24} stroke={1.7} />
                </span>
                <span className="entrada__nombre">{c.nombre}</span>
              </button>
            ))}
      </div>
    </div>
  )
}

/**
 * Búsqueda sin resultados. Es un estado distinto del inventario vacío: aquí sí
 * hay sitios, solo que ninguno coincide, y lo útil es ofrecer una salida.
 */
function SinResultados({ consulta, alLimpiar }) {
  return (
    <div className="vacio">
      <Icon name="search" size={72} stroke={1} style={{ color: 'var(--blue)' }} />
      <p className="vacio__titulo">
        {consulta ? `Nada coincide con «${consulta}»` : 'Sin coincidencias'}
      </p>
      <p className="t-small" style={{ fontSize: 16 }}>
        Prueba con otro nombre, quita los filtros o mira las categorías completas.
      </p>
      <div className="vacio__acciones">
        <button type="button" className="btn btn--green" onClick={alLimpiar}>
          Ver todos los sitios
        </button>
        <Link to="/recorridos" className="btn btn--ghost">
          Explorar recorridos
        </Link>
      </div>
    </div>
  )
}
