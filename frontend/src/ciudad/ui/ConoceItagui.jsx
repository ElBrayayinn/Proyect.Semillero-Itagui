import HeroFoto from '@/compartido/ui/HeroFoto.jsx'
import ImageSlot from '@/compartido/ui/ImageSlot.jsx'
import Icon from '@/compartido/ui/Icon.jsx'
import BannerCta from '@/compartido/ui/BannerCta.jsx'
import useConsulta from '@/compartido/datos/useConsulta.js'
import useSeo from '@/compartido/datos/useSeo.js'
import { usePortal } from '@/compartido/datos/PortalContexto.jsx'
import { Bloque, Lineas } from '@/estados/ui/Esqueleto.jsx'
import ErrorCarga from '@/estados/ui/ErrorCarga.jsx'
import { leerConoce, bloquesOrdenados } from '../datos/ciudad.js'
import '../estilos/conoce-itagui.css'

/**
 * 09 Conoce Itagüí.
 *
 * La página se arma recorriendo el orden que declara el servidor, no una lista
 * fija de secciones. Cada clave de bloque tiene aquí su forma de pintarse; el
 * bloque que llegue con una clave desconocida simplemente no se dibuja, que es
 * mejor que romper la página entera por un contenido nuevo del panel.
 */
export default function ConoceItagui() {
  const consulta = useConsulta(leerConoce, [])
  useSeo(consulta.datos?.seo ?? null)

  if (consulta.error) {
    return (
      <div className="page">
        <ErrorCarga error={consulta.error} recargar={consulta.recargar} />
      </div>
    )
  }

  if (consulta.cargando) {
    return (
      <div className="page" aria-busy="true">
        <Bloque alto={600} radio={24} />
        <section className="shell section--tight">
          <Lineas cantidad={6} alto={16} />
        </section>
      </div>
    )
  }

  const bloques = bloquesOrdenados(consulta.datos)
  const portada = consulta.datos.bloques.portada ?? {}

  return (
    <div className="page">
      <HeroFoto
        foto={portada.imagen}
        alt={portada.titulo}
        placeholder="Foto: Conoce Itagüí"
        alto={600}
        eyebrow={portada.antetitulo}
        titulo={portada.titulo}
        subtitulo={portada.subtitulo}
        tamano="sm"
      />

      {bloques.map(({ clave, contenido }) => (
        <SeccionDeBloque key={clave} clave={clave} contenido={contenido} portada={portada} />
      ))}

      <Cierre />
    </div>
  )
}

/** Cada clave de bloque, con su maquetación. */
function SeccionDeBloque({ clave, contenido, portada }) {
  if (clave === 'portada') return null

  if (clave === 'historia') {
    return (
      <section className="shell section--tight">
        <div className="intro">
          <h2 className="t-h2">{portada.subtitulo}</h2>
          <div>
            {(contenido.parrafos ?? []).map((p, i) => (
              <p className={i === 0 ? 't-lead' : 't-body'} style={{ marginBottom: 18 }} key={i}>
                {p}
              </p>
            ))}
          </div>
        </div>
      </section>
    )
  }

  if (clave === 'cifras') {
    return (
      <section className="shell" style={{ paddingTop: 0 }}>
        <div className="grid grid--4">
          {(contenido.items ?? []).map((c) => (
            <div className="stat" key={c.etiqueta}>
              <p className="stat__num">{c.valor}</p>
              <p className="stat__label">{c.etiqueta}</p>
            </div>
          ))}
        </div>
      </section>
    )
  }

  if (clave === 'hitos') {
    const items = contenido.items ?? []
    return (
      <section className="shell section">
        <h2 className="t-h2" style={{ marginBottom: 40 }}>
          {items.length === 1 ? 'Un momento' : `${enLetras(items.length)} momentos`}
        </h2>
        <div className="hitos">
          {items.map((h) => (
            <article className="hito" key={h.anio}>
              <div className="hito__foto">
                <ImageSlot src={h.imagen} alt={h.titulo} placeholder={`Foto: ${h.titulo}`} />
              </div>
              <p className="hito__año">{h.anio}</p>
              <h3 className="hito__titulo">{h.titulo}</h3>
              <p className="t-small" style={{ lineHeight: 1.6 }}>
                {h.texto}
              </p>
            </article>
          ))}
        </div>
      </section>
    )
  }

  if (clave === 'comunas') {
    return (
      <section className="shell section">
        <h2 className="t-h2" style={{ marginBottom: 40 }}>
          Comuna por comuna
        </h2>
        <div className="grid grid--3">
          {(contenido.items ?? []).map((c) => (
            <div className="comuna" key={c.titulo}>
              <p className="comuna__titulo">{c.titulo}</p>
              <p className="t-small" style={{ lineHeight: 1.65 }}>
                {c.texto}
              </p>
            </div>
          ))}
        </div>
      </section>
    )
  }

  if (clave === 'datos-utiles') {
    return (
      <section className="shell section">
        <h2 className="t-h2" style={{ marginBottom: 40 }}>
          Datos útiles
        </h2>
        <div className="grid grid--3">
          {(contenido.items ?? []).map((u) => (
            <div className="card card-pad" key={u.titulo}>
              <span className="utilIcono">
                <Icon name={u.icono} size={22} stroke={1.5} />
              </span>
              <p className="comuna__titulo" style={{ marginTop: 20 }}>
                {u.titulo}
              </p>
              <p className="t-small" style={{ lineHeight: 1.65 }}>
                {u.texto}
              </p>
            </div>
          ))}
        </div>
      </section>
    )
  }

  return null
}

/** Cierre con las cifras vivas del inventario, no con un número escrito. */
function Cierre() {
  const { configuracion } = usePortal()
  const totales = configuracion?.totales

  return (
    <section className="shell section--tight">
      <BannerCta
        titulo="Ya sabes de dónde viene. Ahora recórrela"
        texto={
          totales
            ? `${totales.sitios} sitios registrados y ${totales.recorridos} recorridos listos para seguir.`
            : 'Sitios registrados y recorridos listos para seguir.'
        }
        accion="Ver los sitios"
        to="/sitios"
      />
    </section>
  )
}

const NUMEROS = ['cero', 'un', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve']

/// «Cinco momentos» se lee mejor que «5 momentos», y el número de hitos lo
/// decide el panel: escribirlo a mano en el título lo dejaría desfasado.
const enLetras = (n) => NUMEROS[n] ?? String(n)
