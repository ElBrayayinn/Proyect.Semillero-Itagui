import { Outlet, useLocation, matchPath } from 'react-router-dom'
import Header from './Header.jsx'
import Footer from './Footer.jsx'
import PanelNavegacion from '@/planeacion/ui/PanelNavegacion.jsx'

/**
 * Rutas cuyo contenido arranca con una fotografía a sangre: en ellas el header
 * entra en estado A (transparente) y solo se vuelve blanco al hacer scroll.
 */
const RUTAS_CON_HERO = ['/', '/sitios/:slug', '/recorridos/:slug', '/agenda/:slug', '/conoce']

/** Vistas a pantalla completa que no llevan pie de página. */
const SIN_FOOTER = ['/mapa', '/carga', '/menu']

export default function PublicLayout() {
  const { pathname } = useLocation()

  const sobreFoto = RUTAS_CON_HERO.some((patron) => matchPath({ path: patron, end: true }, pathname))
  const conFooter = !SIN_FOOTER.includes(pathname)

  return (
    <>
      <Header sobreFoto={sobreFoto} />
      <main id="contenido">
        <Outlet />
      </main>
      {conFooter ? <Footer /> : null}
      {/* Fuera del <main>: la navegación en vivo sobrevive al cambio de vista,
          que es justo lo que pide el diseño. */}
      <PanelNavegacion />
    </>
  )
}
