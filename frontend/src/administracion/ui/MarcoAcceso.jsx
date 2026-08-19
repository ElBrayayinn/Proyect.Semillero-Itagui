import { Link } from 'react-router-dom'

import ImageSlot from '@/compartido/ui/ImageSlot.jsx'
import Icon from '@/compartido/ui/Icon.jsx'
import { usePortal } from '@/compartido/datos/PortalContexto.jsx'
import '../estilos/panel.css'
import '@/compartido/estilos/marca.css'

/**
 * Marco de las pantallas de acceso: entrar, recuperar la contraseña, aceptar
 * una invitación y elegir una contraseña nueva.
 *
 * Las cuatro comparten forma porque son el mismo momento del mismo trámite, y
 * quien llega desde un correo tiene que reconocer al instante que está en el
 * panel del municipio y no en una página de phishing.
 */
export default function MarcoAcceso({ titulo, bajada, pie, children }) {
  const { configuracion } = usePortal()
  const totales = configuracion?.totales
  const institucion = configuracion?.datosInstitucionales

  return (
    <div className="acceso">
      <div className="acceso__panel">
        <div className="acceso__form">
          <Link to="/" className="row" style={{ gap: 10, marginBottom: 40 }}>
            <span className="marca">
              <Icon name="logo" size={17} stroke={2} />
            </span>
            <span
              style={{
                fontWeight: 700,
                fontSize: 18,
                letterSpacing: '-.035em',
                color: 'var(--ink)',
              }}
            >
              {institucion?.nombrePortal ?? 'Turismo Itagüí'}
            </span>
          </Link>

          <h1 className="pnl__titulo" style={{ marginBottom: 8 }}>
            {titulo}
          </h1>
          <p className="pnl__bajada" style={{ marginBottom: 36 }}>
            {bajada}
          </p>

          {children}

          {pie ?? (
            <p className="t-small" style={{ marginTop: 24, fontSize: 14 }}>
              El acceso queda registrado en la bitácora de auditoría del municipio.
            </p>
          )}
        </div>
      </div>

      <div className="acceso__foto">
        <ImageSlot
          src={configuracion?.seo?.imagenPorDefecto ?? '/assets/ciudad-valle.png'}
          alt="Itagüí desde el sur del valle"
          placeholder="Foto: Itagüí desde el sur del valle"
          eager
        />
        <div className="acceso__velo" />
        <div className="acceso__fotoTexto">
          <p className="t-kicker" style={{ color: 'var(--yellow)', marginBottom: 12 }}>
            Inventario turístico municipal
          </p>
          <p style={{ fontSize: 30, lineHeight: 1.2, letterSpacing: '-.035em', fontWeight: 600 }}>
            {totales
              ? `${totales.sitios} sitios, ${totales.recorridos} recorridos y ${totales.eventosProximos} eventos por venir.`
              : 'El inventario turístico de Itagüí, al día.'}
          </p>
        </div>
      </div>
    </div>
  )
}
