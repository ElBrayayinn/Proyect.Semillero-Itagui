import { useEffect, useMemo, useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import Icon from '@/compartido/ui/Icon.jsx'
import BuscadorHeader from '@/busqueda/ui/BuscadorHeader.jsx'
import { usePortal } from '@/compartido/datos/PortalContexto.jsx'
import useMiRecorrido from '@/planeacion/datos/MiRecorridoContexto.jsx'
import { conCifras } from '../datos/navegacion.js'
import '../estilos/header.css'
import '@/compartido/estilos/marca.css'
import '@/compartido/estilos/desplegables.css'

/**
 * HeaderPrincipal — una sola línea, cuatro enlaces, un botón.
 *
 * Estado A: sobre fotografía arranca transparente con texto blanco.
 * Estado B: al bajar 40 px adopta fondo blanco con sombra difusa, en 260 ms.
 * En las vistas sin hero fotográfico entra directamente en estado B.
 */
export default function Header({ sobreFoto = false }) {
  const [scrolled, setScrolled] = useState(false)
  const [movilAbierto, setMovilAbierto] = useState(false)
  const navigate = useNavigate()

  const { configuracion } = usePortal()
  const { paradas } = useMiRecorrido()

  /// Los conteos del menú vienen de la API; el de «Mi recorrido», del cliente.
  const menu = useMemo(() => {
    const base = conCifras(configuracion?.totales)
    if (!paradas.length) return base
    return base.map((grupo) => ({
      ...grupo,
      items: grupo.items.map((item) =>
        item.to === '/mi-recorrido'
          ? { ...item, nota: `${paradas.length} ${paradas.length === 1 ? 'parada' : 'paradas'}` }
          : item,
      ),
    }))
  }, [configuracion?.totales, paradas.length])

  useEffect(() => {
    if (!sobreFoto) return undefined
    const onScroll = () => setScrolled(window.scrollY > 40)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [sobreFoto])

  // Al cerrar el menú móvil se devuelve el scroll a la página.
  useEffect(() => {
    document.body.style.overflow = movilAbierto ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [movilAbierto])

  const solido = !sobreFoto || scrolled

  return (
    <header className={`hdr ${solido ? 'hdr--solid' : ''}`}>
      <div className="hdr__bg" />

      <div className="hdr__inner">
        <Link to="/" className="hdr__logo" onClick={() => setMovilAbierto(false)}>
          <span className="marca">
            <Icon name="logo" size={17} stroke={2} />
          </span>
          <span className="hdr__wordmark">Turismo Itagüí</span>
        </Link>

        <nav className="hdr__nav" aria-label="Principal">
          {menu.map((grupo) => (
            <div className="dd" key={grupo.label}>
              <NavLink to={grupo.to} className="hdr__link">
                {grupo.label}
                <Icon name="chevronDown" size={13} stroke={2.2} className="ddc" />
              </NavLink>

              <div
                className={`ddp ${grupo.alineado === 'derecha' ? 'ddp--right' : ''}`}
                style={{ minWidth: grupo.ancho }}
              >
                <div className="ddp__panel">
                  {grupo.items.map((item) => (
                    <Link
                      key={item.to + item.titulo}
                      to={item.to}
                      className={`ddl ${item.inline ? 'ddl--inline' : ''}`}
                    >
                      <span className="ddl__titulo">{item.titulo}</span>
                      <span className="ddl__nota">{item.nota}</span>
                    </Link>
                  ))}
                  {grupo.pie ? (
                    <>
                      <span className="ddp__sep" />
                      <Link to={grupo.pie.to} className="ddl ddl--cta">
                        {grupo.pie.icon ? <Icon name={grupo.pie.icon} size={15} stroke={1.7} /> : null}
                        {grupo.pie.titulo}
                        <Icon name="arrowRight" size={15} stroke={1.8} />
                      </Link>
                    </>
                  ) : null}
                </div>
              </div>
            </div>
          ))}
        </nav>

        <div className="hdr__acciones">
          <BuscadorHeader />
          <button type="button" className="btn btn--green hdr__cta" onClick={() => navigate('/planea')}>
            Planea tu visita
          </button>
          <button
            type="button"
            className="hdr__hamburguesa"
            aria-label={movilAbierto ? 'Cerrar menú' : 'Abrir menú'}
            aria-expanded={movilAbierto}
            aria-controls="menu-movil"
            onClick={() => setMovilAbierto((v) => !v)}
          >
            <Icon name={movilAbierto ? 'close' : 'menu'} size={22} />
          </button>
        </div>
      </div>

      {movilAbierto ? (
        <div className="hdr__movil" id="menu-movil">
          {menu.map((grupo) => (
            <section key={grupo.label} className="hdr__movilGrupo">
              <p className="hdr__movilTitulo">{grupo.label}</p>
              {grupo.items.map((item) => (
                <Link
                  key={item.to + item.titulo}
                  to={item.to}
                  className="hdr__movilEnlace"
                  onClick={() => setMovilAbierto(false)}
                >
                  <span>{item.titulo}</span>
                  <span className="hdr__movilNota">{item.nota}</span>
                </Link>
              ))}
              {grupo.pie ? (
                <Link
                  to={grupo.pie.to}
                  className="hdr__movilEnlace hdr__movilEnlace--cta"
                  onClick={() => setMovilAbierto(false)}
                >
                  <span>{grupo.pie.titulo}</span>
                  <Icon name="arrowRight" size={16} stroke={1.8} />
                </Link>
              ) : null}
            </section>
          ))}

          <Link
            to="/planea"
            className="btn btn--green btn--block hdr__movilCta"
            onClick={() => setMovilAbierto(false)}
          >
            Planea tu visita
          </Link>
        </div>
      ) : null}
    </header>
  )
}
