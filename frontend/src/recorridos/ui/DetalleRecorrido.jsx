import { useCallback } from 'react'
import { Link, useParams } from 'react-router-dom'

import HeroFoto from '@/compartido/ui/HeroFoto.jsx'
import ImageSlot from '@/compartido/ui/ImageSlot.jsx'
import Icon from '@/compartido/ui/Icon.jsx'
import SubnavFicha from '@/compartido/ui/SubnavFicha.jsx'
import useConsulta from '@/compartido/datos/useConsulta.js'
import comoParrafos from '@/compartido/datos/texto.js'
import useSeo from '@/compartido/datos/useSeo.js'
import { EsqueletoFicha } from '@/estados/ui/Esqueleto.jsx'
import ErrorCarga from '@/estados/ui/ErrorCarga.jsx'
import TarjetaRecorrido from './TarjetaRecorrido.jsx'
import { obtenerRecorrido, listarRecorridos, TODOS } from '../datos/recorridos.js'
import '../estilos/detalle-recorrido.css'
import '@/sitios/estilos/mosaico.css'

const SECCIONES = [
  { id: 'resumen', texto: 'Resumen' },
  { id: 'itinerario', texto: 'Itinerario' },
  { id: 'otros', texto: 'Otros recorridos' },
]

/**
 * 06 Detalle de recorrido.
 *
 * Cada parada es una ficha real del inventario: el nombre enlaza a ella y los
 * tiempos entre paradas los calculó el servidor con la matriz de distancias.
 */
export default function DetalleRecorrido() {
  const { slug } = useParams()

  const consulta = useConsulta(
    useCallback((senal) => obtenerRecorrido(slug, senal), [slug]),
    [slug],
  )

  const otros = useConsulta(
    useCallback((senal) => listarRecorridos(TODOS.valor, senal), []),
    [],
    { activo: Boolean(consulta.datos) },
  )

  const rec = consulta.datos
  useSeo(rec?.seo ?? null)

  if (consulta.cargando) {
    return (
      <div className="page">
        <section className="shell section--tight" aria-busy="true">
          <EsqueletoFicha />
        </section>
      </div>
    )
  }

  if (consulta.error || !rec) {
    return (
      <div className="page">
        <ErrorCarga
          error={consulta.error}
          recargar={consulta.recargar}
          volverA="/recorridos"
          textoVolver="Ver los recorridos"
        />
      </div>
    )
  }

  const relacionados = (otros.datos?.datos ?? []).filter((r) => r.slug !== rec.slug).slice(0, 3)
  const parrafos = comoParrafos(rec.descripcion)

  return (
    <div className="page">
      <HeroFoto
        foto={rec.imagen?.url}
        alt={rec.imagen?.alt}
        placeholder={`Foto: ${rec.nombre}`}
        alto={600}
        etiquetas={[rec.tipoTexto, `${rec.totalParadas} paradas · ${rec.distanciaTexto ?? ''}`.trim()]}
        titulo={rec.nombre}
        tamano="sm"
      />

      <section className="shell" style={{ paddingTop: 28 }}>
        <SubnavFicha
          secciones={SECCIONES}
          migas={[
            { texto: 'Inicio', ruta: '/' },
            { texto: 'Recorridos', ruta: '/recorridos' },
            { texto: rec.nombre },
          ]}
          accion={
            <Link to="/planea" className="btn btn--green btn--sm" style={{ height: 44 }}>
              Armar el mío
            </Link>
          }
        />
      </section>

      <section className="shell section--tight">
        <div className="detalle">
          <div>
            <div id="resumen" data-seccion tabIndex={-1}>
              {parrafos.map((p, i) => (
                <p key={i} className={i === 0 ? 'detalle__entrada' : 't-body'} style={{ marginBottom: 24 }}>
                  {p}
                </p>
              ))}

              <div className="grid grid--4" style={{ gap: 20, margin: '48px 0 72px' }}>
                <Cifra valor={rec.totalParadas} nota="Paradas" />
                <Cifra valor={rec.distanciaTexto ?? '—'} nota="De recorrido" />
                <Cifra valor={rec.duracionTexto ?? '—'} nota="Duración estimada" />
                <Cifra valor={rec.dificultadTexto} nota="Dificultad" />
              </div>

              {/* El aviso de discrepancia lo redacta el servidor comparando la
                  duración que anuncia el recorrido con la que dan las paradas
                  más la caminata. No se calla: quien va a caminar merece saberlo. */}
              {rec.duracion?.discrepancia ? (
                <p className="avisoDuracion">
                  <Icon name="info" size={17} stroke={1.8} />
                  {rec.duracion.aviso}
                </p>
              ) : null}
            </div>

            <h2 className="t-h3 detalle__h2" id="itinerario" data-seccion tabIndex={-1} style={{ marginBottom: 32 }}>
              El itinerario
            </h2>
            <ol className="itinerario">
              {rec.paradas.map((p, i) => (
                <li className="parada" key={p.sitio.slug}>
                  <div className="parada__eje">
                    <span className={`parada__num ${i === rec.paradas.length - 1 ? 'is-final' : ''}`}>
                      {p.orden}
                    </span>
                    {i < rec.paradas.length - 1 ? <span className="parada__linea" /> : null}
                  </div>
                  <div className={`parada__cuerpo ${i < rec.paradas.length - 1 ? 'has-sep' : ''}`}>
                    <div>
                      <p className="t-small" style={{ marginBottom: 6, fontSize: 14 }}>
                        {p.estanciaMinutos} min aquí
                        {p.desdeAnterior
                          ? ` · ${p.desdeAnterior.texto} desde la parada anterior (${p.desdeAnterior.minutosCaminando} min a pie)`
                          : ''}
                      </p>
                      <h3 className="parada__titulo">
                        <Link to={`/sitios/${p.sitio.slug}`}>{p.sitio.nombre}</Link>
                      </h3>
                      <p className="t-small" style={{ fontSize: 16, lineHeight: 1.65 }}>
                        {p.notas ?? p.sitio.entradilla}
                      </p>
                    </div>
                    <div className="parada__foto">
                      <ImageSlot
                        src={p.sitio.imagen?.url}
                        alt={p.sitio.imagen?.alt}
                        placeholder={`Foto: ${p.sitio.nombre}`}
                      />
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <aside className="aside">
            <div className="asideCard">
              <p className="asideCard__titulo">Haz este recorrido</p>
              <div className="asideCard__lista" style={{ gap: 16 }}>
                <FilaDato icon="route" titulo="Distancia">
                  {rec.distanciaTexto ?? 'Sin calcular'}
                  {rec.distancia?.aproximada ? ' (aproximada)' : ''}
                </FilaDato>
                <FilaDato icon="clock" titulo="Duración">
                  {rec.duracion?.textoDeclarada ?? rec.duracionTexto}
                </FilaDato>
                <FilaDato icon="walk" titulo="Dificultad">
                  {rec.dificultadTexto}
                  {rec.accesible ? ' · Accesible en silla de ruedas' : ''}
                </FilaDato>
                {rec.guia?.disponible ? (
                  <FilaDato icon="users" titulo="Guía">
                    {rec.guia.dias} a las {rec.guia.hora} · cupo para {rec.guia.cupoMaximo}
                  </FilaDato>
                ) : null}
              </div>

              {rec.guia?.disponible ? (
                <Link
                  to="/contacto"
                  className="btn btn--green btn--block"
                  style={{ height: 56, fontSize: 17 }}
                >
                  Reservar con guía
                </Link>
              ) : null}
              <Link
                to="/planea"
                className="btn btn--ghost btn--block"
                style={{ marginTop: 10, height: 52 }}
              >
                Adaptarlo a mi visita
              </Link>
            </div>
          </aside>
        </div>
      </section>

      {relacionados.length ? (
        <section className="shell section--tight" id="otros" data-seccion tabIndex={-1}>
          <h2 className="t-h2" style={{ fontSize: 'clamp(32px,3.8vw,48px)', marginBottom: 40 }}>
            Otros recorridos
          </h2>
          <div className="grid grid--3">
            {relacionados.map((r) => (
              <TarjetaRecorrido key={r.slug} recorrido={r} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  )
}

function Cifra({ valor, nota }) {
  return (
    <div className="card--md" style={{ background: 'var(--surface)', padding: 26 }}>
      <p className="recCifra">{valor}</p>
      <p className="t-small" style={{ marginTop: 8 }}>
        {nota}
      </p>
    </div>
  )
}

function FilaDato({ icon, titulo, children }) {
  return (
    <div className="filaDato">
      <Icon name={icon} size={19} stroke={1.5} className="filaDato__icon" />
      <div>
        <p className="filaDato__titulo">{titulo}</p>
        <p className="filaDato__texto">{children}</p>
      </div>
    </div>
  )
}
