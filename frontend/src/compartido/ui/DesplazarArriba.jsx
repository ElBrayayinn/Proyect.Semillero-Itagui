import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

/** Cada cambio de ruta arranca arriba, como cada vista del diseño. */
export default function ScrollToTop() {
  const { pathname } = useLocation()

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return null
}
