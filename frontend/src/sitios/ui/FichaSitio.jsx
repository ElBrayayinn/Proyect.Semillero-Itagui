import { useCallback, useState } from 'react'
import { Link, useParams } from 'react-router-dom'

import HeroFoto from '@/compartido/ui/HeroFoto.jsx'
import ImageSlot from '@/compartido/ui/ImageSlot.jsx'
import Icon from '@/compartido/ui/Icon.jsx'
import Estrellas from '@/compartido/ui/Estrellas.jsx'
import Mapa, { ControlesZoom, MarcadorDestino, SelectorPunto } from '@/compartido/ui/Mapa.jsx'
import SubnavFicha from '@/compartido/ui/SubnavFicha.jsx'
import useConsulta from '@/compartido/datos/useConsulta.js'
import comoParrafos from '@/compartido/datos/texto.js'
import { urlWeb, webLegible, enlacesDeRedes } from '@/compartido/datos/enlaces.js'
import useSeo from '@/compartido/datos/useSeo.js'
import { EsqueletoFicha } from '@/estados/ui/Esqueleto.jsx'
import ErrorCarga from '@/estados/ui/ErrorCarga.jsx'
import useMiRecorrido from '@/planeacion/datos/MiRecorridoContexto.jsx'
import useNavegacion from '@/planeacion/datos/NavegacionContexto.jsx'
import ModalUbicacion from '@/planeacion/ui/ModalUbicacion.jsx'
import TileSitio from './TileSitio.jsx'
import { obtenerSitio, sitiosCercanos, nombrePlano, tramoDe } from '../datos/sitios.js'
import '../estilos/ficha-sitio.css'

/** Secciones de la subnav. Son anclas de esta misma página, no navegación. */
const SECCIONES = [
  { id: 'resumen', texto: 'Resumen' },
  { id: 'galeria', texto: 'Galería' },
  { id: 'como-llegar', texto: 'Cómo llegar' },
  { id: 'horarios', texto: 'Horarios' },
  { id: 'cercanos', texto: 'Sitios cercanos' },
]

/**
 * 03 Ficha de sitio.
 *
 * Toda la información sale de `/api/sitios/:slug` en una sola petición, que es
 * la contraparte de la regla de la tarjeta: el mosaico no precarga esto, y a
 * cambio la ficha lo pide entero de una vez en vez de en seis llamadas.
 */
export default function FichaSitio() {
  const { slug } = useParams()
  const [pidiendoUbicacion, setPidiendoUbicacion] = useState(false)
  const [modo, setModo] = useState('PIE')
  const [marcandoPunto, setMarcandoPunto] = useState(false)

  const { estaGuardado, estaEnRecorrido, alternarGuardado, alternarParada, lleno } = useMiRecorrido()
  const navegacion = useNavegacion()

  const ficha = useConsulta(
    useCallback((senal) => obtenerSitio(slug, senal), [slug]),
    [slug],
  )

  const cercanos = useConsulta(
    useCallback((senal) => sitiosCercanos(slug, 2000, senal), [slug]),
    [slug],
    /// No tiene sentido pedir los cercanos de una ficha que no cargó.
    { activo: Boolean(ficha.datos) },
  )

  const sitio = ficha.datos
  useSeo(sitio?.seo ?? null)

  if (ficha.cargando) {
    return (
      <div className="page">
        <section className="shell section--tight" aria-busy="true">
          <EsqueletoFicha />
        </section>
      </div>
    )
  }

  if (ficha.error || !sitio) {
    return (
      <div className="page">
        <ErrorCarga
          error={ficha.error}
          recargar={ficha.recargar}
          volverA="/sitios"
          textoVolver="Ver todos los sitios"
        />
      </div>
    )
  }

  const nombre = nombrePlano(sitio)
  const guardado = estaGuardado(sitio.slug)
  const enRecorrido = estaEnRecorrido(sitio.slug)
  const parrafos = comoParrafos(sitio.descripcionLarga)
  const web = urlWeb(sitio.contacto?.sitioWeb)
  const redes = enlacesDeRedes(sitio.contacto?.redes)

  const migas = [
    { texto: 'Inicio', ruta: '/' },
    { texto: 'Sitios', ruta: '/sitios' },
    ...(sitio.categoria
      ? [{ texto: sitio.categoria.nombre, ruta: `/sitios?categoria=${sitio.categoria.slug}` }]
      : []),
    { texto: nombre },
  ]

  const irAlSitio = async () => {
    setPidiendoUbicacion(false)
    await navegacion.iniciar({ id: sitio.id, nombre, ubicacion: sitio.ubicacion }, modo)
  }

  /// Sin permiso de ubicación (o por elección propia) el visitante marca su
  /// punto de partida directamente en el mapa de «Cómo llegar»: el motor de
  /// navegación ya sabía arrancar desde un origen así (`iniciarDesde`), solo
  /// hacía falta el gesto para capturarlo.
  const alEmpezarAMarcar = () => {
    setPidiendoUbicacion(false)
    setMarcandoPunto(true)
    document.getElementById('como-llegar')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const alElegirPunto = async (punto) => {
    setMarcandoPunto(false)
    await navegacion.iniciarDesde(punto, { id: sitio.id, nombre, ubicacion: sitio.ubicacion }, modo)
  }

  return (
    <div className="page">
      <HeroFoto
        foto={sitio.imagen?.url}
        alt={sitio.imagen?.alt}
        placeholder={`Foto: ${nombre}`}
        alto={640}
        etiquetas={[sitio.categoria?.nombre, sitio.comuna].filter(Boolean)}
        colorPrincipal={sitio.categoria?.color}
        credito={sitio.imagen?.credito}
        titulo={nombre}
      />

      <section className="shell" style={{ paddingTop: 28 }}>
        <SubnavFicha
          secciones={SECCIONES}
          migas={migas}
          accion={
            <button
              type="button"
              className={`btn btn--sm ${enRecorrido ? 'btn--ghost' : 'btn--green'}`}
              style={{ height: 44 }}
              onClick={() => alternarParada(sitio)}
              disabled={!enRecorrido && lleno}
            >
              {enRecorrido ? 'Quitar del recorrido' : 'Añadir a un recorrido'}
            </button>
          }
        />
      </section>

      <section className="shell section--tight">
        <div className="detalle">
          <div>
            <div id="resumen" data-seccion tabIndex={-1}>
              <p className="detalle__entrada">{sitio.entradilla}</p>
              <DescripcionConFotos parrafos={parrafos} fotos={sitio.galeria} nombre={nombre} />

              {sitio.serviciosTexto?.length ? (
                <div className="servicios">
                  {sitio.serviciosTexto.map((s) => (
                    <span className="servicio" key={s.clave}>
                      <Icon name={s.icono} size={17} stroke={1.5} style={{ color: 'var(--blue)' }} />
                      {s.texto}
                    </span>
                  ))}
                </div>
              ) : null}
            </div>

            <h2 className="t-h3 detalle__h2" id="galeria" data-seccion tabIndex={-1}>
              Galería
            </h2>
            <Galeria fotos={sitio.galeria} nombre={nombre} />

            <h2 className="t-h3 detalle__h2 detalle__h2--sep" id="como-llegar" data-seccion tabIndex={-1}>
              Cómo llegar
            </h2>
            <Mapa alto={420} centro={sitio.ubicacion} zoom={16}>
              <MarcadorDestino punto={sitio.ubicacion} />
              <SelectorPunto activo={marcandoPunto} alElegir={alElegirPunto} />
              {marcandoPunto ? (
                <div className="plano__avisoSeleccion">
                  <Icon name="pin" size={16} stroke={1.8} />
                  Toca el mapa para marcar tu punto de partida
                  <button type="button" onClick={() => setMarcandoPunto(false)} aria-label="Cancelar">
                    <Icon name="close" size={14} stroke={2} />
                  </button>
                </div>
              ) : (
                <div className="plano__tarjeta">
                  <p style={{ marginBottom: 4, fontSize: 16, fontWeight: 600, letterSpacing: '-.02em' }}>
                    {sitio.direccion ?? sitio.comuna}
                  </p>
                  <p className="t-small">{sitio.comuna}</p>
                </div>
              )}
              <ControlesZoom />
            </Mapa>

            {sitio.horarios?.length ? (
              <>
                <h2 className="t-h3 detalle__h2 detalle__h2--sep" id="horarios" data-seccion tabIndex={-1}>
                  Horarios
                </h2>
                <table className="tablaHorario">
                  <tbody>
                    {sitio.horarios.map((h) => (
                      <tr key={h.dia}>
                        <th scope="row">{h.nombre}</th>
                        <td>{h.cerrado ? 'Cerrado' : h.texto}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </>
            ) : null}

            {sitio.tarifas?.length ? (
              <>
                <h2 className="t-h3 detalle__h2 detalle__h2--sep">Tarifas</h2>
                <table className="tablaHorario">
                  <tbody>
                    {sitio.tarifas.map((t) => (
                      <tr key={t.concepto}>
                        <th scope="row">
                          {t.concepto}
                          {t.nota ? <span className="t-small"> · {t.nota}</span> : null}
                        </th>
                        <td>{t.valor ? `$ ${t.valor.toLocaleString('es-CO')}` : 'Gratis'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </>
            ) : null}
          </div>

          <aside className="aside">
            <div className="asideCard">
              {sitio.apertura ? (
                <div className="asideCard__estado">
                  <span className={`punto ${sitio.apertura.abiertoAhora ? 'punto--verde' : ''}`} />
                  <span className="asideCard__abierto">
                    {sitio.apertura.abiertoAhora ? 'Abierto ahora' : 'Cerrado'}
                  </span>
                  <span className="t-small">· {sitio.apertura.mensaje}</span>
                </div>
              ) : null}

              <div className="asideCard__lista">
                {sitio.horarios?.length ? (
                  <FilaDato icon="clock" titulo="Horario">
                    {resumirHorario(sitio.horarios)}
                  </FilaDato>
                ) : null}
                <FilaDato icon="pin" titulo="Dirección">
                  {sitio.direccion ?? 'Itagüí, Antioquia'}
                  <br />
                  {sitio.comuna}
                </FilaDato>
                {sitio.contacto?.telefono || sitio.contacto?.correo ? (
                  <FilaDato icon="phone" titulo="Contacto">
                    {sitio.contacto.telefono ? (
                      <a href={`tel:${sitio.contacto.telefono.replace(/\s/g, '')}`}>
                        {sitio.contacto.telefono}
                      </a>
                    ) : null}
                    {sitio.contacto.telefono && sitio.contacto.correo ? <br /> : null}
                    {sitio.contacto.correo ? (
                      <a href={`mailto:${sitio.contacto.correo}`}>{sitio.contacto.correo}</a>
                    ) : null}
                  </FilaDato>
                ) : null}

                {/* Sitio web y redes. Para un comercio registrado suele ser la
                    forma real de contactarlo —reservas, cartas, novedades— y
                    hasta ahora la ficha las guardaba sin enseñarlas. */}
                {web ? (
                  <FilaDato icon="web" titulo="Sitio web">
                    <a href={web} target="_blank" rel="noopener noreferrer">
                      {webLegible(web)}
                    </a>
                  </FilaDato>
                ) : null}

                {redes.length ? (
                  <FilaDato icon="share" titulo="Redes sociales">
                    <span className="filaDato__redes">
                      {redes.map((r) => (
                        <a
                          key={r.clave}
                          href={r.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="redEnlace"
                        >
                          <Icon name={r.icono} size={16} stroke={1.6} />
                          {r.texto}
                        </a>
                      ))}
                    </span>
                  </FilaDato>
                ) : null}
              </div>

              <button
                type="button"
                className="btn btn--green btn--block"
                style={{ height: 56, fontSize: 17 }}
                onClick={() => setPidiendoUbicacion(true)}
                disabled={!sitio.ubicacion}
              >
                <Icon name="navigation" size={19} stroke={1.8} />
                Ir al sitio
              </button>

              <div className="asideCard__acciones">
                <button
                  type="button"
                  className={`btn btn--ghost ${guardado ? 'is-marcado' : ''}`}
                  onClick={() => alternarGuardado(sitio)}
                  aria-pressed={guardado}
                >
                  <Icon name="heart" size={17} filled={guardado} />
                  {guardado ? 'Guardado' : 'Guardar'}
                </button>
                <button
                  type="button"
                  className={`btn btn--ghost ${enRecorrido ? 'is-marcado' : ''}`}
                  onClick={() => alternarParada(sitio)}
                  aria-pressed={enRecorrido}
                  disabled={!enRecorrido && lleno}
                >
                  <Icon name={enRecorrido ? 'check' : 'plus'} size={17} />
                  {enRecorrido ? 'En tu recorrido' : 'Añadir'}
                </button>
              </div>

              {sitio.totalResenas > 0 ? (
                <div className="asideCard__nota">
                  <span className="row" style={{ gap: 8 }}>
                    <Estrellas valor={sitio.calificacion} />
                    <span style={{ fontSize: 15, fontWeight: 600 }}>
                      {String(sitio.calificacion).replace('.', ',')}
                    </span>
                  </span>
                  <span className="t-small">{sitio.totalResenas} reseñas</span>
                </div>
              ) : null}
            </div>

            {sitio.recorridos?.length ? (
              <div className="asideCard asideCard--secundaria">
                <p className="t-kicker" style={{ marginBottom: 12 }}>
                  Está en estos recorridos
                </p>
                {sitio.recorridos.map((r) => (
                  <Link key={r.slug} to={`/recorridos/${r.slug}`} className="asideEnlace">
                    <span>{r.nombre}</span>
                    <span className="t-small">
                      Parada {r.paradaNumero} · {r.duracionTexto}
                    </span>
                  </Link>
                ))}
              </div>
            ) : null}
          </aside>
        </div>
      </section>

      <section className="shell section--tight" id="cercanos" data-seccion tabIndex={-1}>
        <div className="section-head">
          <h2 className="t-h2" style={{ fontSize: 'clamp(32px,3.8vw,48px)' }}>
            Sitios cercanos
          </h2>
          <Link to="/sitios" className="link-more">
            Ver todos <Icon name="arrowRight" size={17} stroke={1.8} />
          </Link>
        </div>

        {cercanos.datos?.length ? (
          <div className="mosaico mosaico--corto">
            {cercanos.datos.slice(0, 3).map((c, i) => (
              <TileSitio
                key={c.slug}
                sitio={c}
                etiqueta={`${c.categoria?.nombre} · ${c.distanciaTexto ?? ''}`.trim()}
                span={tramoDe(i + 1)}
                conIr={i === 0}
              />
            ))}
          </div>
        ) : cercanos.cargando ? (
          <p className="t-small">Buscando lo que hay alrededor…</p>
        ) : (
          <p className="t-small">No hay otros sitios registrados a menos de dos kilómetros.</p>
        )}
      </section>

      {pidiendoUbicacion ? (
        <ModalUbicacion
          sitio={{ nombre }}
          modo={modo}
          alCambiarModo={setModo}
          alAceptar={irAlSitio}
          alElegirEnMapa={alEmpezarAMarcar}
          alCerrar={() => setPidiendoUbicacion(false)}
        />
      ) : null}
    </div>
  )
}

/**
 * Párrafos de la descripción larga, intercalados con fotos de la galería.
 *
 * Con dos fotos o más, el relato se lee como un reportaje —párrafo, foto,
 * párrafo, foto— en vez de dejar todo el texto corrido y las fotos aparte en
 * otra sección. Con 0 o 1 fotos no hay con qué intercalar y se conserva el
 * comportamiento de siempre. La portada (`sitio.imagen`) no entra aquí: solo
 * se usan las de `sitio.galeria`, para no repetirla.
 */
function DescripcionConFotos({ parrafos, fotos = [], nombre }) {
  const puedeIntercalar = fotos.length >= 2 && parrafos.length > 0

  if (!puedeIntercalar) {
    return parrafos.map((p, i) => (
      <p className="t-body" style={{ marginBottom: i === parrafos.length - 1 ? 48 : 20 }} key={i}>
        {p}
      </p>
    ))
  }

  // Una foto tras cada uno de los primeros párrafos, hasta agotar la más
  // corta de las dos listas; si sobran párrafos siguen corridos, sin más
  // fotos que intercalar.
  const intercalables = Math.min(parrafos.length, fotos.length)

  return parrafos.map((p, i) => {
    const ultimoParrafo = i === parrafos.length - 1
    const foto = i < intercalables ? fotos[i] : null

    return (
      <FragmentoDescripcion
        key={i}
        parrafo={p}
        margenParrafo={foto ? 20 : ultimoParrafo ? 48 : 20}
        foto={foto}
        margenFoto={ultimoParrafo ? 48 : 28}
        nombre={nombre}
      />
    )
  })
}

function FragmentoDescripcion({ parrafo, margenParrafo, foto, margenFoto, nombre }) {
  return (
    <>
      <p className="t-body" style={{ marginBottom: margenParrafo }}>
        {parrafo}
      </p>
      {foto ? (
        <div className="descripcionFoto" style={{ marginBottom: margenFoto }}>
          <ImageSlot src={foto.url} alt={foto.alt} placeholder={`Foto de ${nombre}`} />
        </div>
      ) : null}
    </>
  )
}

/** La galería del diseño: una grande, una ancha, una normal y el enlace al resto. */
function Galeria({ fotos = [], nombre }) {
  if (!fotos.length) {
    return <p className="t-small">Esta ficha todavía no tiene galería.</p>
  }

  const [primera, segunda, tercera] = fotos
  const restantes = Math.max(0, fotos.length - 3)

  return (
    <div className="galeriaFicha">
      <div className="galeriaFicha__celda galeriaFicha__celda--grande">
        <ImageSlot src={primera?.url} alt={primera?.alt} placeholder={`Foto de ${nombre}`} />
      </div>
      {segunda ? (
        <div className="galeriaFicha__celda galeriaFicha__celda--ancha">
          <ImageSlot src={segunda.url} alt={segunda.alt} placeholder={`Foto de ${nombre}`} />
        </div>
      ) : null}
      {tercera ? (
        <div className="galeriaFicha__celda">
          <ImageSlot src={tercera.url} alt={tercera.alt} placeholder={`Foto de ${nombre}`} />
        </div>
      ) : null}
      {restantes ? (
        <Link to="/galeria" className="galeriaFicha__celda galeriaFicha__mas">
          <span>+{restantes} fotos</span>
        </Link>
      ) : null}
    </div>
  )
}

/**
 * Resumen del horario para la tarjeta lateral: agrupa los días seguidos con el
 * mismo horario, que es como lo escribiría una persona.
 */
function resumirHorario(horarios) {
  const orden = [1, 2, 3, 4, 5, 6, 0]
  const dias = orden.map((d) => horarios.find((h) => h.dia === d)).filter(Boolean)

  const grupos = []
  for (const dia of dias) {
    const texto = dia.cerrado ? 'Cerrado' : dia.texto
    const ultimo = grupos[grupos.length - 1]
    if (ultimo && ultimo.texto === texto) ultimo.hasta = dia.nombre
    else grupos.push({ desde: dia.nombre, hasta: null, texto })
  }

  return grupos.map((g) => (
    <span key={g.desde}>
      {g.hasta ? `${g.desde} a ${g.hasta}` : g.desde} · {g.texto}
      <br />
    </span>
  ))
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
