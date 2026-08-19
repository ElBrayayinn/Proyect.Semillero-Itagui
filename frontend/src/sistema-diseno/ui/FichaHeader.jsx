import ImageSlot from '@/compartido/ui/ImageSlot.jsx'
import Icon from '@/compartido/ui/Icon.jsx'
import '../estilos/ficha-componente.css'
import '@/compartido/estilos/marca.css'
import '@/compartido/estilos/desplegables.css'

/**
 * Vista «Header» del diseño: ficha del componente HeaderPrincipal con sus dos
 * estados y las tres reglas que lo gobiernan.
 */

const REGLAS = [
  {
    titulo: 'Altura y anclaje',
    texto:
      '88px fijos. Sticky en todas las vistas. Transición de estado en 260ms ease, sin desplazamiento del contenido.',
  },
  {
    titulo: 'Enlaces',
    texto: 'Cuatro, separados 40px, 15px/500. Sin contadores, sin datos, sin submenús desplegados.',
  },
  {
    titulo: 'Acción',
    texto:
      'Un único botón píldora verde #009F47, 46px de alto. Icono de búsqueda opcional a su izquierda.',
  },
]

export default function FichaHeader() {
  return (
    <div className="page">
      <section className="shell" style={{ padding: '150px 0 160px' }}>
        <p className="t-kicker" style={{ marginBottom: 10 }}>
          Componente
        </p>
        <h1 className="specTitulo">HeaderPrincipal</h1>
        <p className="t-sub" style={{ maxWidth: 620, marginBottom: 64 }}>
          Una sola línea, cuatro enlaces, un botón. El mismo componente se usa sin variación en las
          vistas 01, 02 y 03: sobre fotografía arranca transparente y al bajar 40px adopta fondo
          blanco con sombra difusa.
        </p>

        <div className="stack" style={{ gap: 56 }}>
          {/* Estado A */}
          <div>
            <div className="specEtiqueta">
              <span className="specEtiqueta__nombre">Estado A — sobre el hero</span>
              <span className="t-small">fondo transparente · texto blanco · sin sombra</span>
            </div>
            <div className="specLienzo">
              <div className="specLienzo__foto">
                <ImageSlot src="/assets/valle-neblina.png" placeholder="Foto: Turismo Itagüí" />
              </div>
              <div className="specLienzo__velo" />
              <BarraDemo modo="claro" />
            </div>
          </div>

          {/* Estado B */}
          <div>
            <div className="specEtiqueta">
              <span className="specEtiqueta__nombre">Estado B — tras hacer scroll</span>
              <span className="t-small">
                fondo blanco · texto tinta · sombra 0 8px 28px rgba(20,24,28,.07)
              </span>
            </div>
            <div className="specFondo">
              <BarraDemo modo="solido" />
            </div>
          </div>

          <div className="grid grid--3" style={{ gap: 20 }}>
            {REGLAS.map((r) => (
              <div className="stat" style={{ padding: '24px 26px' }} key={r.titulo}>
                <p className="t-eyebrow" style={{ fontSize: 14, marginBottom: 6 }}>
                  {r.titulo}
                </p>
                <p className="t-small">{r.texto}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}

/** Maqueta estática de la barra: no navega, solo muestra la composición. */
function BarraDemo({ modo }) {
  const claro = modo === 'claro'
  return (
    <div className={`barraDemo ${claro ? '' : 'barraDemo--solido'}`}>
      <span className="row" style={{ gap: 10 }}>
        <span className="marca">
          <Icon name="logo" size={17} stroke={2} />
        </span>
        <span className="barraDemo__wordmark">Turismo Itagüí</span>
      </span>
      <span className="barraDemo__nav">
        <span className={claro ? '' : 'barraDemo__navActivo'}>Itagüí</span>
        <span>Sitios</span>
        <span>Agenda</span>
        <span>Contacto</span>
      </span>
      <span className="row" style={{ gap: 10 }}>
        <span className="barraDemo__icono">
          <Icon name="search" size={19} />
        </span>
        <span className="barraDemo__cta">Planea tu visita</span>
      </span>
    </div>
  )
}
