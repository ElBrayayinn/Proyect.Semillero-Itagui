import ImageSlot from './ImageSlot.jsx'
import '../estilos/hero-foto.css'

/**
 * Cabecera fotográfica de las vistas de detalle (03, 06, 08 y 09): marco de
 * esquinas redondeadas a 24 px, velo vertical en tres paradas y el bloque de
 * título anclado abajo a la izquierda.
 */
export default function HeroFoto({
  foto,
  alt,
  placeholder,
  alto = 640,
  etiquetas = [],
  eyebrow,
  titulo,
  subtitulo,
  tamano = 'md',
  colorPrincipal,
  credito,
}) {
  return (
    <section className="heroFoto" style={{ '--hero-alto': `${alto}px` }}>
      <div className="heroFoto__marco">
        <ImageSlot src={foto} alt={alt} placeholder={placeholder} eager />
        <div className="heroFoto__velo" />
        {/* El crédito no es decoración: la licencia de uso libre de la foto lo
            exige (igual que en la galería pública, ver Galeria.jsx). */}
        {credito ? <span className="heroFoto__credito">{credito}</span> : null}

        <div className="heroFoto__texto">
          {etiquetas.length ? (
            <span className="heroFoto__etiquetas">
              {etiquetas.map((e, i) => (
                <span
                  key={e}
                  className={i === 0 ? 'pill' : 'pill heroFoto__pillSuave'}
                  style={i === 0 && colorPrincipal ? { background: colorPrincipal, color: '#fff' } : undefined}
                >
                  {e}
                </span>
              ))}
            </span>
          ) : null}
          {eyebrow ? <p className="heroFoto__eyebrow">{eyebrow}</p> : null}
          <h1 className={`heroFoto__titulo heroFoto__titulo--${tamano}`}>{titulo}</h1>
          {subtitulo ? <p className="heroFoto__subtitulo">{subtitulo}</p> : null}
        </div>
      </div>
    </section>
  )
}
