import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '@/compartido/ui/Icon.jsx'
import '@/sistema-diseno/estilos/subnav.css'
import '../estilos/subnav-ficha.css'

/**
 * Subnavegación de las fichas largas (§8.5 del diseño).
 *
 * Tres reglas que el diseño fija y que aquí se cumplen literalmente:
 *
 *  · **Aparece al llegar a la descripción**, no antes. Se detecta con un
 *    centinela vacío puesto justo encima del cuerpo: cuando sale por arriba de
 *    la pantalla, la barra entra. Un `scrollY > 500` a ojo se rompe en cuanto
 *    el hero cambia de alto en un móvil.
 *  · **Las pestañas son anclas, no navegación.** Llevan a una sección de esta
 *    misma página; por eso son `<a href="#...">` y no rutas. Un lector de
 *    pantalla y el botón «atrás» las tratan como lo que son.
 *  · **Migas de máximo cuatro niveles y la última nunca es enlace**, porque la
 *    última miga es la página en la que ya se está.
 *
 * La sección activa se sigue con `IntersectionObserver` y no con un cálculo de
 * `scrollTop` por sección: el navegador ya sabe qué se está viendo, y
 * preguntárselo cuesta mucho menos que recalcular posiciones en cada píxel.
 */
export default function SubnavFicha({ secciones, migas = [], accion = null }) {
  const [visible, setVisible] = useState(false)
  const [activa, setActiva] = useState(secciones[0]?.id)
  const centinela = useRef(null)

  useEffect(() => {
    const nodo = centinela.current
    if (!nodo) return undefined

    const vigia = new IntersectionObserver(([entrada]) => setVisible(!entrada.isIntersecting), {
      /// Se dispara cuando el centinela cruza la línea del header.
      rootMargin: '-88px 0px 0px 0px',
    })
    vigia.observe(nodo)
    return () => vigia.disconnect()
  }, [])

  useEffect(() => {
    const nodos = secciones
      .map((seccion) => document.getElementById(seccion.id))
      .filter(Boolean)
    if (!nodos.length) return undefined

    const vigia = new IntersectionObserver(
      (entradas) => {
        const visibles = entradas.filter((e) => e.isIntersecting)
        if (visibles.length) setActiva(visibles[0].target.id)
      },
      // La banda estrecha bajo el header evita el parpadeo entre dos secciones
      // que se ven a la vez: solo cuenta la que está justo debajo de la barra.
      { rootMargin: '-140px 0px -70% 0px' },
    )

    for (const nodo of nodos) vigia.observe(nodo)
    return () => vigia.disconnect()
  }, [secciones])

  const irA = (evento, id) => {
    evento.preventDefault()
    const destino = document.getElementById(id)
    if (!destino) return
    destino.scrollIntoView({ behavior: 'smooth', block: 'start' })
    /// Sin esto, el foco se queda arriba y el teclado no sigue al visitante.
    destino.setAttribute('tabindex', '-1')
    destino.focus({ preventScroll: true })
  }

  return (
    <>
      <div ref={centinela} aria-hidden="true" />

      {migas.length ? (
        <nav className="migas" aria-label="Migas de pan">
          <ol>
            {migas.slice(0, 4).map((miga, indice) => {
              const ultima = indice === Math.min(migas.length, 4) - 1
              return (
                <li key={miga.texto}>
                  {ultima || !miga.ruta ? (
                    <span aria-current={ultima ? 'page' : undefined}>{miga.texto}</span>
                  ) : (
                    <>
                      <Link to={miga.ruta}>{miga.texto}</Link>
                      <Icon name="chevronRight" size={14} stroke={1.8} />
                    </>
                  )}
                </li>
              )
            })}
          </ol>
        </nav>
      ) : null}

      <div className={`subnavFicha ${visible ? 'is-visible' : ''}`}>
        <div className="shell">
          <div className="subnav">
            <div className="subnav__enlaces">
              {secciones.map((seccion) => (
                <a
                  key={seccion.id}
                  href={`#${seccion.id}`}
                  className={`subnav__enlace ${activa === seccion.id ? 'is-activo' : ''}`}
                  aria-current={activa === seccion.id ? 'true' : undefined}
                  onClick={(e) => irA(e, seccion.id)}
                >
                  {seccion.texto}
                </a>
              ))}
            </div>
            {/* Como máximo una acción, en verde y a la derecha. */}
            {accion}
          </div>
        </div>
      </div>

      {/* La barra está fuera del flujo: este hueco ocupa su sitio para que el
          cuerpo de la ficha empiece donde manda la maqueta. */}
      <div className="subnavFicha__hueco" aria-hidden="true" />
    </>
  )
}
