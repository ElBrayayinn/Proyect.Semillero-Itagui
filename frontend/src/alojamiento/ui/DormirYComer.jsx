import { useCallback, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

import ImageSlot from '@/compartido/ui/ImageSlot.jsx'
import Icon from '@/compartido/ui/Icon.jsx'
import BannerCta from '@/compartido/ui/BannerCta.jsx'
import useConsulta from '@/compartido/datos/useConsulta.js'
import useSeo, { seoDePagina } from '@/compartido/datos/useSeo.js'
import { EsqueletoTarjetas, Pildora } from '@/estados/ui/Esqueleto.jsx'
import ErrorCarga from '@/estados/ui/ErrorCarga.jsx'
import { listarAlojamiento, listarGastronomia, enPesos, FILTROS, TODOS } from '../datos/alojamiento.js'
import '@/compartido/estilos/tarjeta-foto.css'
import '../estilos/dormir-y-comer.css'

/**
 * 10 Dormir y comer.
 *
 * El RNT sólo se anuncia cuando el sitio lo tiene registrado. Poner el sello a
 * todos sería exactamente el problema que el Registro Nacional de Turismo
 * existe para evitar.
 */
export default function DormirYComer() {
  const [filtro, setFiltro] = useState(TODOS.valor)

  useSeo(
    useMemo(
      () =>
        seoDePagina({
          titulo: 'Dónde dormir y comer en Itagüí',
          descripcion:
            'Hoteles con RNT vigente y cocina de barrio del municipio, con precios, servicios y calificación.',
          ruta: '/dormir-y-comer',
        }),
      [],
    ),
  )

  const hoteles = useConsulta(
    useCallback((senal) => listarAlojamiento(filtro, senal), [filtro]),
    [filtro],
  )

  const restaurantes = useConsulta(
    useCallback((senal) => listarGastronomia(filtro, senal), [filtro]),
    [filtro],
  )

  const lista = hoteles.datos?.datos ?? []
  const comida = restaurantes.datos?.datos ?? []
  const totalComida = restaurantes.datos?.paginacion?.total ?? comida.length

  return (
    <div className="page">
      <section className="shell page-head">
        <p className="t-eyebrow" style={{ marginBottom: 14 }}>
          Dormir y comer
        </p>
        <div className="cabecera">
          <h1 className="t-h1">Dónde quedarse y dónde comer</h1>
          <p className="t-sub" style={{ lineHeight: 1.65, marginBottom: 10 }}>
            Alojamientos con Registro Nacional de Turismo vigente y la cocina de barrio que hace
            que valga la pena quedarse a almorzar.
          </p>
        </div>
        <div className="chips" style={{ gap: 10, marginTop: 56 }}>
          {FILTROS.map((f) => (
            <button
              key={f.valor}
              type="button"
              className={`chip ${filtro === f.valor ? 'is-activo' : ''}`}
              aria-pressed={filtro === f.valor}
              onClick={() => setFiltro(f.valor)}
            >
              {f.texto}
            </button>
          ))}
          <Pildora texto="Filtrando…" visible={hoteles.refrescando || restaurantes.refrescando} />
        </div>
      </section>

      {/* ── Alojamiento ────────────────────────────────────────────────── */}
      <section className="shell" aria-busy={hoteles.cargando} style={{ paddingTop: 56 }}>
        <h2 className="t-h2" style={{ fontSize: 'clamp(30px,3.4vw,44px)', marginBottom: 32 }}>
          Alojamiento
        </h2>

        {hoteles.error ? (
          <ErrorCarga error={hoteles.error} recargar={hoteles.recargar} compacto />
        ) : hoteles.cargando ? (
          <EsqueletoTarjetas cantidad={3} columnas={1} alto={280} />
        ) : lista.length ? (
          <div
            className={`stack transicion ${hoteles.refrescando ? 'transicion--fuera' : ''}`}
            style={{ gap: 24 }}
          >
            {lista.map((h) => (
              <Hotel key={h.slug} sitio={h} />
            ))}
          </div>
        ) : (
          <p className="t-small">
            {filtro === TODOS.valor
              ? 'Todavía no hay alojamientos publicados en el directorio.'
              : 'Ningún alojamiento cumple ese filtro.'}
          </p>
        )}
      </section>

      {/* ── Restaurantes ───────────────────────────────────────────────── */}
      <section className="shell section" aria-busy={restaurantes.cargando}>
        <div className="section-head">
          <h2 className="t-h2" style={{ fontSize: 'clamp(30px,3.4vw,44px)' }}>
            Dónde comer
          </h2>
          <Link to="/sitios?categoria=gastronomia" className="link-more">
            Ver los {totalComida} sitios de comida{' '}
            <Icon name="arrowRight" size={17} stroke={1.8} />
          </Link>
        </div>

        {restaurantes.error ? (
          <ErrorCarga error={restaurantes.error} recargar={restaurantes.recargar} compacto />
        ) : restaurantes.cargando ? (
          <EsqueletoTarjetas cantidad={4} columnas={4} alto={300} />
        ) : comida.length ? (
          <div className={`grid grid--4 transicion ${restaurantes.refrescando ? 'transicion--fuera' : ''}`}>
            {comida.map((r) => (
              <Restaurante key={r.slug} sitio={r} />
            ))}
          </div>
        ) : (
          <p className="t-small">Ningún sitio de comida cumple ese filtro.</p>
        )}
      </section>

      <section className="shell section--tight">
        <BannerCta
          titulo="¿Tienes hotel o restaurante en Itagüí?"
          texto="Con tu RNT vigente puedes aparecer en este directorio sin costo. La verificación toma cinco días hábiles."
          accion="Registrar mi negocio"
          to="/registrar"
        />
      </section>
    </div>
  )
}

/** Fila de alojamiento: foto a la izquierda, ficha y precio a la derecha. */
function Hotel({ sitio }) {
  const precio = enPesos(sitio.atributos?.precioDesde)

  return (
    <article className="hc hotel">
      <div className="hotel__foto">
        <div className="hi" style={{ position: 'absolute', inset: 0 }}>
          <ImageSlot
            src={sitio.imagen?.url}
            alt={sitio.imagen?.alt}
            placeholder={`Foto: ${sitio.nombre}`}
          />
        </div>
        {/* El sello sólo aparece si el RNT está en la ficha del sitio. */}
        {sitio.atributos?.rnt ? (
          <span className="pill pill--green hotel__rnt">
            <Icon name="checkCircle" size={14} stroke={2} />
            RNT {sitio.atributos.rnt}
          </span>
        ) : null}
      </div>

      <div className="hotel__cuerpo">
        <div>
          <p className="hotel__meta">
            <Icon name="star" size={14} filled style={{ color: 'var(--yellow)' }} />
            <strong>{String(sitio.calificacion ?? '—').replace('.', ',')}</strong>
            <span className="t-small">
              · {sitio.totalResenas} reseñas · {sitio.comuna}
            </span>
          </p>
          <h3 className="t-h3" style={{ margin: '8px 0 12px' }}>
            <Link to={`/sitios/${sitio.slug}`}>{sitio.nombre}</Link>
          </h3>
          <p className="t-body" style={{ maxWidth: '62ch' }}>
            {sitio.entradilla}
          </p>
          <div className="hotel__servicios">
            {sitio.accesible ? (
              <span className="servicio">
                <Icon name="accessible" size={16} stroke={1.5} style={{ color: 'var(--blue)' }} />
                Accesible en silla de ruedas
              </span>
            ) : null}
            {sitio.apertura?.mensaje ? (
              <span className="servicio">
                <Icon name="clock" size={16} stroke={1.5} style={{ color: 'var(--blue)' }} />
                {sitio.apertura.mensaje}
              </span>
            ) : null}
          </div>
        </div>

        <div className="hotel__precio">
          {precio ? (
            <span className="stack">
              <span className="t-small">Desde</span>
              <span className="hotel__valor">{precio}</span>
              <span className="t-small">por noche</span>
            </span>
          ) : (
            <span className="t-small">Consulta la tarifa en la ficha</span>
          )}
          <Link to={`/sitios/${sitio.slug}`} className="btn btn--green">
            Ver la ficha
          </Link>
        </div>
      </div>
    </article>
  )
}

/** Tarjeta de restaurante. */
function Restaurante({ sitio }) {
  const { tipoCocina, rangoPrecio, domicilios } = sitio.atributos ?? {}

  return (
    <Link to={`/sitios/${sitio.slug}`} className="hc tarjetaFoto">
      <div className="tarjetaFoto__foto">
        <div className="hi" style={{ position: 'absolute', inset: 0 }}>
          <ImageSlot
            src={sitio.imagen?.url}
            alt={sitio.imagen?.alt}
            placeholder={`Foto: ${sitio.nombre}`}
          />
        </div>
      </div>
      <div className="tarjetaFoto__cuerpo">
        <p className="t-eyebrow" style={{ fontSize: 13, marginBottom: 8 }}>
          {[tipoCocina, rangoPrecio].filter(Boolean).join(' · ') || sitio.categoria?.nombre}
        </p>
        <h3 className="tarjetaFoto__titulo">{sitio.nombre}</h3>
        <p className="t-small" style={{ marginBottom: 12, lineHeight: 1.55 }}>
          {sitio.entradilla}
        </p>
        <p className="hotel__meta">
          <Icon name="star" size={14} filled style={{ color: 'var(--yellow)' }} />
          <strong>{String(sitio.calificacion ?? '—').replace('.', ',')}</strong>
          <span className="t-small">
            · {sitio.comuna}
            {domicilios ? ' · con domicilios' : ''}
          </span>
        </p>
      </div>
    </Link>
  )
}
