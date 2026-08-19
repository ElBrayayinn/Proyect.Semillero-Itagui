import { useCallback } from 'react'
import { Link, useParams } from 'react-router-dom'

import HeroFoto from '@/compartido/ui/HeroFoto.jsx'
import Icon from '@/compartido/ui/Icon.jsx'
import SubnavFicha from '@/compartido/ui/SubnavFicha.jsx'
import useConsulta from '@/compartido/datos/useConsulta.js'
import comoParrafos from '@/compartido/datos/texto.js'
import useSeo from '@/compartido/datos/useSeo.js'
import { EsqueletoFicha } from '@/estados/ui/Esqueleto.jsx'
import ErrorCarga from '@/estados/ui/ErrorCarga.jsx'
import api from '@/compartido/datos/api.js'
import TarjetaEvento from './TarjetaEvento.jsx'
import { obtenerEvento } from '../datos/eventos.js'
import '../estilos/detalle-evento.css'

/**
 * 08 Detalle de evento.
 *
 * El aviso de cierre de vías va arriba del todo, antes que la programación:
 * a quien vive en la calle 51 le importa más que el orden de las tarimas.
 */
export default function DetalleEvento() {
  const { slug } = useParams()

  const consulta = useConsulta(
    useCallback((senal) => obtenerEvento(slug, senal), [slug]),
    [slug],
  )

  const ev = consulta.datos
  useSeo(ev?.seo ?? null)

  if (consulta.cargando) {
    return (
      <div className="page">
        <section className="shell section--tight" aria-busy="true">
          <EsqueletoFicha />
        </section>
      </div>
    )
  }

  if (consulta.error || !ev) {
    return (
      <div className="page">
        <ErrorCarga
          error={consulta.error}
          recargar={consulta.recargar}
          volverA="/agenda"
          textoVolver="Ver la agenda"
        />
      </div>
    )
  }

  const secciones = [
    { id: 'sobre', texto: 'El evento' },
    ...(ev.programacion?.length ? [{ id: 'programacion', texto: 'Programación' }] : []),
    { id: 'donde', texto: 'Dónde es' },
    ...(ev.relacionados?.length ? [{ id: 'otros', texto: 'Otros eventos' }] : []),
  ]

  const parrafos = comoParrafos(ev.descripcion)

  const acceso = ev.entradaLibre ? 'Entrada libre' : (ev.costo ?? 'Entrada con costo')

  return (
    <div className="page">
      <HeroFoto
        foto={ev.imagen?.url}
        alt={ev.imagen?.alt}
        placeholder={`Foto: ${ev.titulo}`}
        alto={560}
        etiquetas={[ev.categoriaTexto, ev.cancelado ? 'Cancelado' : acceso]}
        eyebrow={`${ev.fechaTexto}${ev.todoElDia ? '' : ` · ${ev.horaTexto}`}`}
        titulo={ev.titulo}
        tamano="xs"
      />

      <section className="shell" style={{ paddingTop: 28 }}>
        <SubnavFicha
          secciones={secciones}
          migas={[
            { texto: 'Inicio', ruta: '/' },
            { texto: 'Agenda', ruta: '/agenda' },
            { texto: ev.titulo },
          ]}
          accion={
            <a href={api.archivo(ev.urlCalendario)} className="btn btn--green btn--sm" style={{ height: 44 }}>
              Añadir al calendario
            </a>
          }
        />
      </section>

      <section className="shell section--tight">
        {/* Un evento cancelado se anuncia antes que nada: quien llega aquí
            probablemente venía a confirmar la hora. */}
        {ev.cancelado ? (
          <p className="avisoFuerte" role="alert">
            <Icon name="alert" size={20} stroke={1.8} />
            Este evento fue cancelado. La Secretaría informará si se reprograma.
          </p>
        ) : null}

        {ev.avisoCierreDeVias ? (
          <p className="avisoVias">
            <Icon name="bus" size={19} stroke={1.7} />
            {ev.avisoCierreDeVias.mensaje}
          </p>
        ) : null}

        <div className="detalle">
          <div>
            <div id="sobre" data-seccion tabIndex={-1}>
              {parrafos.map((p, i) => (
                <p key={i} className={i === 0 ? 'detalle__entrada' : 't-body'} style={{ marginBottom: 24 }}>
                  {p}
                </p>
              ))}

              <div className="grid grid--3" style={{ gap: 20, margin: '48px 0 72px' }}>
                <Cifra valor={ev.duracionTexto ?? '—'} nota="Duración" />
                <Cifra
                  valor={ev.aforo ? ev.aforo.toLocaleString('es-CO') : 'Sin límite'}
                  nota="Aforo"
                />
                <Cifra valor={ev.publico ?? 'Todo público'} nota="Público" />
              </div>
            </div>

            {ev.programacion?.length ? (
              <>
                <h2 className="t-h3 detalle__h2" id="programacion" data-seccion tabIndex={-1}>
                  Programación
                </h2>
                <ol className="programa">
                  {ev.programacion.map((p) => (
                    <li className="programa__fila" key={`${p.hora}-${p.descripcion}`}>
                      <span className="programa__hora">{p.hora}</span>
                      <span className="programa__texto">{p.descripcion}</span>
                    </li>
                  ))}
                </ol>
              </>
            ) : null}

            <h2
              className="t-h3 detalle__h2 detalle__h2--sep"
              id="donde"
              data-seccion
              tabIndex={-1}
            >
              Dónde es
            </h2>
            <div className="dondeEs">
              <div>
                <p className="dondeEs__lugar">
                  {ev.lugar?.slug ? (
                    <Link to={`/sitios/${ev.lugar.slug}`}>{ev.lugar.nombre}</Link>
                  ) : (
                    ev.lugar?.nombre
                  )}
                </p>
                <p className="t-small" style={{ marginTop: 6 }}>
                  {ev.lugar?.direccion ?? ev.lugar?.comuna}
                </p>
              </div>
              <p className="dondeEs__acceso">
                <strong>{acceso}</strong>
                <span className="t-small">
                  {' '}
                  · {ev.requiereInscripcion ? 'con inscripción previa' : 'sin inscripción'}
                </span>
              </p>
            </div>

            {ev.requiereInscripcion && ev.urlInscripcion ? (
              <a
                href={ev.urlInscripcion}
                className="btn btn--green"
                style={{ marginTop: 20, height: 52 }}
                target="_blank"
                rel="noreferrer"
              >
                Inscribirme
                <Icon name="arrowUpRight" size={17} stroke={1.8} />
              </a>
            ) : null}
          </div>

          <aside className="aside">
            <div className="asideCard">
              <div className="asideCard__lista">
                <FilaDato icon="calendar" titulo="Fecha y hora">
                  {ev.fechaTexto}
                  <br />
                  {ev.todoElDia
                    ? 'Todo el día'
                    : `Desde las ${ev.horaTexto}${ev.duracionTexto ? ` · ${ev.duracionTexto}` : ''}`}
                </FilaDato>
                <FilaDato icon="pin" titulo="Lugar">
                  {ev.lugar?.nombre}
                  <br />
                  {ev.lugar?.direccion ?? ev.lugar?.comuna}
                </FilaDato>
                {ev.organizador ? (
                  <FilaDato icon="users" titulo="Organiza">
                    {ev.organizador}
                  </FilaDato>
                ) : null}
              </div>

              {/* El .ics lo arma el servidor: es el único que sabe la zona
                  horaria del evento y si hay que marcarlo como cancelado. */}
              <a
                href={api.archivo(ev.urlCalendario)}
                className="btn btn--green btn--block"
                style={{ height: 56, fontSize: 17 }}
              >
                <Icon name="calendar" size={19} stroke={1.8} />
                Añadir al calendario
              </a>

              {ev.lugar?.slug ? (
                <Link
                  to={`/sitios/${ev.lugar.slug}`}
                  className="btn btn--ghost btn--block"
                  style={{ marginTop: 10, height: 52 }}
                >
                  <Icon name="pin" size={18} stroke={1.7} />
                  Ver la ficha del lugar
                </Link>
              ) : null}
            </div>
          </aside>
        </div>
      </section>

      {ev.relacionados?.length ? (
        <section className="shell section--tight" id="otros" data-seccion tabIndex={-1}>
          <div className="section-head">
            <h2 className="t-h2" style={{ fontSize: 'clamp(30px,3.6vw,44px)' }}>
              Otros eventos
            </h2>
            <Link to="/agenda" className="link-more">
              Ver la agenda <Icon name="arrowRight" size={17} stroke={1.8} />
            </Link>
          </div>
          <div className="grid grid--3">
            {ev.relacionados.map((e) => (
              <TarjetaEvento key={e.slug} evento={e} />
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
      <p className="evCifra">{valor}</p>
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
