import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import ImageSlot from '@/compartido/ui/ImageSlot.jsx'
import Icon from '@/compartido/ui/Icon.jsx'
import TarjetaEvento from '@/agenda/ui/TarjetaEvento.jsx'
import BannerCta from '@/compartido/ui/BannerCta.jsx'
import Estrellas from '@/compartido/ui/Estrellas.jsx'
import FilaRecorrido from '@/recorridos/ui/FilaRecorrido.jsx'
import TileSitio from '@/sitios/ui/TileSitio.jsx'
import api from '@/compartido/datos/api.js'
import useConsulta from '@/compartido/datos/useConsulta.js'
import useSeo from '@/compartido/datos/useSeo.js'
import { Bloque, EsqueletoMosaico, EsqueletoTarjetas, Lineas } from '@/estados/ui/Esqueleto.jsx'
import ErrorCarga from '@/estados/ui/ErrorCarga.jsx'
import { tramoDe } from '@/sitios/datos/sitios.js'
import {
  leerPortada,
  sitiosDestacados,
  recorridosDestacados,
  proximosEventos,
  MS_POR_ANUNCIO,
} from '../datos/portada.js'
import '../estilos/portada.css'

/**
 * 01 Portada.
 *
 * Cada franja carga por su cuenta y muestra su propio esqueleto. Es a propósito:
 * con una sola consulta para toda la vista, un fallo del catálogo de recorridos
 * dejaría la portada entera en blanco, y la portada es la puerta del portal.
 */
export default function Portada() {
  const contenido = useConsulta(leerPortada, [])
  const destacados = useConsulta(sitiosDestacados, [])
  const recorridos = useConsulta(recorridosDestacados, [])
  const eventos = useConsulta(proximosEventos, [])

  useSeo(contenido.datos?.seo ?? null)

  if (contenido.error) {
    return (
      <div className="page">
        <ErrorCarga error={contenido.error} recargar={contenido.recargar} volverA="/sitios" textoVolver="Ver los sitios" />
      </div>
    )
  }

  const datos = contenido.datos

  return (
    <div className="page">
      <Carrusel anuncios={datos?.anuncios} valoracion={datos?.valoracion} cargando={contenido.cargando} />

      {/* ── Presentación de la ciudad ──────────────────────────────────── */}
      <section className="shell section--loose portada__introSection">
        <div className="intro portada__intro">
          {contenido.cargando ? (
            <>
              <Bloque alto={90} radio={14} />
              <Lineas cantidad={5} alto={14} />
            </>
          ) : (
            <>
              <h2 className="t-h2 t-h2--lg">{datos.presentacion?.titulo}</h2>
              <div>
                {(datos.presentacion?.parrafos ?? []).map((p, i) => (
                  <p key={i} className={`${i === 0 ? 't-lead' : 't-body'} portada__parrafo`}>
                    {p}
                  </p>
                ))}
              </div>
            </>
          )}
        </div>

        <div className="grid grid--4 portada__cifras">
          {contenido.cargando
            ? Array.from({ length: 4 }, (_, i) => <Bloque key={i} alto={120} radio={18} />)
            : datos.cifras.map((c) => (
                <div className="stat" key={c.clave}>
                  <p className="stat__num">{c.valor}</p>
                  <p className="stat__label">{c.texto}</p>
                </div>
              ))}
        </div>
      </section>

      {/* ── Sitios destacados ──────────────────────────────────────────── */}
      <section className="shell section" aria-busy={destacados.cargando}>
        <div className="section-head">
          <h2 className="t-h2">Sitios destacados</h2>
          <Link to="/sitios" className="link-more">
            Ver los {datos?.totales.sitios ?? ''} sitios <Icon name="arrowRight" size={17} stroke={1.8} />
          </Link>
        </div>
        {destacados.cargando ? (
          <EsqueletoMosaico cantidad={7} />
        ) : (
          <div className="mosaico">
            {(destacados.datos ?? []).map((s, i) => {
              const tramo = tramoDe(i)
              return <TileSitio key={s.slug} sitio={s} span={tramo} conIr={tramo.col === 2} />
            })}
          </div>
        )}
      </section>

      {/* ── Cómo recorrer la ciudad ────────────────────────────────────── */}
      {datos?.pasos?.length ? (
        <section className="shell section">
          <div className="pasos">
            <h2 className="pasos__titulo">Cómo recorrer la ciudad</h2>
            <p className="pasos__bajada">
              Cuatro pasos para pasar de la curiosidad a un plan con hora, ruta y parada final.
            </p>
            <div className="pasos__grid">
              {datos.pasos.map((p) => (
                <div key={p.numero}>
                  <div className="pasos__head">
                    <span className="pasos__n">{p.numero}</span>
                    <Icon name={p.icono} size={30} stroke={1.2} />
                  </div>
                  <p className="pasos__nombre">{p.titulo}</p>
                  <p className="pasos__texto">{p.texto}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* ── Recorridos recomendados ────────────────────────────────────── */}
      <section className="shell section" aria-busy={recorridos.cargando}>
        <div className="section-head">
          <div>
              <h2 className="t-h2 portada__subtitulo">
              Recorridos recomendados
            </h2>
            <p className="t-sub">Itinerarios curados por la Secretaría de Turismo.</p>
          </div>
          <Link to="/recorridos" className="link-more">
            Ver los {datos?.totales.recorridos ?? ''} recorridos{' '}
            <Icon name="arrowRight" size={17} stroke={1.8} />
          </Link>
        </div>
        <div className="stack portada__lista">
          {recorridos.cargando
            ? Array.from({ length: 3 }, (_, i) => <Bloque key={i} alto={260} radio={24} />)
            : (recorridos.datos ?? []).map((r) => <FilaRecorrido key={r.slug} recorrido={r} />)}
        </div>
      </section>

      {/* ── Agenda ─────────────────────────────────────────────────────── */}
      <section className="shell section" aria-busy={eventos.cargando}>
        <div className="section-head">
          <h2 className="t-h2">Lo que viene</h2>
          <Link to="/agenda" className="link-more">
            Ver la agenda completa <Icon name="arrowRight" size={17} stroke={1.8} />
          </Link>
        </div>
        {eventos.cargando ? (
          <EsqueletoTarjetas cantidad={4} columnas={4} alto={280} />
        ) : eventos.datos?.length ? (
          <div className="grid grid--4">
            {eventos.datos.map((e) => (
              <TarjetaEvento key={e.slug} evento={e} />
            ))}
          </div>
        ) : (
          <p className="t-small">No hay eventos programados por ahora.</p>
        )}
      </section>

      {/* ── Testimonios ────────────────────────────────────────────────── */}
      {datos?.testimonios?.length ? (
        <section className="shell section">
        <h2 className="t-h2 portada__subtitulo portada__subtitulo--separado">
            Lo que dicen quienes vinieron
          </h2>
          <div className="resenas">
            <div className="resenas__col">
              {datos.testimonios[0] ? <Resena t={datos.testimonios[0]} destacado /> : null}
              {datos.valoracion.promedio ? (
                <div className="resenas__nota">
                  <p className="resenas__notaNum">
                    {String(datos.valoracion.promedio).replace('.', ',')} / 5
                  </p>
                  <p className="resenas__notaTexto">
                    Promedio de {datos.valoracion.total} reseñas verificadas por la Secretaría.
                  </p>
                </div>
              ) : null}
            </div>
            <div className="resenas__col resenas__col--baja">
              {datos.testimonios.slice(1, 3).map((t, i) => (
                <Resena key={i} t={t} medio={i === 0} />
              ))}
            </div>
            <div className="resenas__col resenas__col--media">
              {datos.testimonios.slice(3, 5).map((t, i) => (
                <Resena key={i} t={t} />
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* ── Aliados ────────────────────────────────────────────────────── */}
      {datos?.aliados?.length ? (
        <section className="section--tight portada__aliados">
          <p className="aliados__label">Con el respaldo de</p>
          <div className="aliados mq">
            {[0, 1].map((copia) => (
              <div className="aliados__tira" key={copia} aria-hidden={copia === 1}>
                {datos.aliados.map((a) => (
                  <span className="aliados__nombre" key={a}>
                    {a}
                  </span>
                ))}
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {/* ── Cierre ─────────────────────────────────────────────────────── */}
      <section className="shell section--tight">
        <BannerCta
          alto
          titulo="Tu próximo plan queda a quince minutos"
          texto="Arma tu visita con los sitios abiertos hoy, la agenda de la semana y un recorrido a tu medida."
          accion="Planea tu visita"
          to="/planea"
        />
      </section>
    </div>
  )
}

/** Carrusel de anuncios: 6 s por anuncio, con fundido de 700 ms. */
function Carrusel({ anuncios, valoracion, cargando }) {
  const [actual, setActual] = useState(0)
  const total = anuncios?.length ?? 0

  useEffect(() => {
    if (total < 2) return undefined
    const reloj = setInterval(() => setActual((i) => (i + 1) % total), MS_POR_ANUNCIO)
    return () => clearInterval(reloj)
  }, [total])

  if (cargando || !total) {
    return (
      <section className="hero" aria-busy={cargando}>
        <div className="hero__marco">
          <Bloque alto="100%" radio={24} />
        </div>
      </section>
    )
  }

  return (
    <section className="hero">
      <div className="hero__marco">
        {anuncios.map((a, i) => (
          <div
            key={a.titulo}
            className={`hero__slide ${i === actual ? 'is-activo' : ''}`}
            aria-hidden={i !== actual}
          >
            <div className="hero__foto">
              <ImageSlot src={api.imagen(a.imagen)} alt={a.alt} placeholder={`Foto: ${a.etiqueta}`} eager={i === 0} />
              <div className="hero__velo" />
            </div>
            <div className="hero__texto">
              <span className="pill pill--lg">{a.etiqueta}</span>
              <h1 className="display hero__titulo">
                {a.titulo}
                <br />
                <span className="hero__resalte">{a.resalte}</span>
              </h1>
            </div>
          </div>
        ))}

        {/* Indicadores: el activo mide 44 px, los demás 22 px. */}
        <div className="hero__dashes">
          {anuncios.map((a, i) => (
            <button
              key={a.titulo}
              type="button"
              className={`hero__dash ${i === actual ? 'is-activo' : ''}`}
              aria-label={`Anuncio ${i + 1}: ${a.etiqueta}`}
              aria-current={i === actual}
              onClick={() => setActual(i)}
            />
          ))}
        </div>

        {valoracion?.promedio ? (
          <div className="hero__flotantes">
            <div className="hero__chip hero__chip--nota">
              <Estrellas valor={valoracion.promedio} />
              <span style={{ fontSize: 15, fontWeight: 600, letterSpacing: '-.02em' }}>
                {String(valoracion.promedio).replace('.', ',')}
              </span>
              <span className="t-small" style={{ fontSize: 14 }}>
                · {valoracion.total} reseñas
              </span>
            </div>
          </div>
        ) : null}
      </div>
    </section>
  )
}

function Resena({ t, destacado = false, medio = false }) {
  return (
    <div className="card card-pad">
      <div style={{ marginBottom: 18 }}>
        <Estrellas valor={t.calificacion} />
      </div>
      <p className={`resena__texto ${destacado ? 'is-grande' : ''} ${medio ? 'is-medio' : ''}`}>
        {t.texto}
      </p>
      <div className="resena__autor">
        <span className="resena__avatar" />
        <span className="stack" style={{ lineHeight: 1.3 }}>
          <span style={{ fontSize: 16, fontWeight: 600 }}>{t.nombre}</span>
          <span className="t-small" style={{ fontSize: 14 }}>
            sobre {t.sitio?.nombre}
          </span>
        </span>
      </div>
    </div>
  )
}
