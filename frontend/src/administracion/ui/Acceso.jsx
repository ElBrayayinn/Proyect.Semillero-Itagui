import { useState } from 'react'
import { Navigate, useLocation, useNavigate, Link } from 'react-router-dom'

import ImageSlot from '@/compartido/ui/ImageSlot.jsx'
import Icon from '@/compartido/ui/Icon.jsx'
import { usePortal } from '@/compartido/datos/PortalContexto.jsx'
import { Girador } from '@/estados/ui/Esqueleto.jsx'
import useSesion from '../datos/SesionContexto.jsx'
import '../estilos/panel.css'
import '@/compartido/estilos/marca.css'

/**
 * 24 Acceso al panel.
 *
 * No hay casilla de «recordarme»: la sesión ya la mantiene la cookie de
 * refresco, que dura lo que decide el servidor. Ofrecer un interruptor que no
 * hace nada distinto sería mentirle a quien lo marca.
 */
export default function Acceso() {
  const { iniciarSesion, autenticado, comprobando } = useSesion()
  const { configuracion } = usePortal()
  const navegar = useNavigate()
  const { state } = useLocation()

  const [correo, setCorreo] = useState('')
  const [contrasena, setContrasena] = useState('')
  const [error, setError] = useState(null)
  const [enviando, setEnviando] = useState(false)

  /// Quien ya tiene sesión no debería volver a ver esta pantalla.
  if (!comprobando && autenticado) return <Navigate to={state?.destino ?? '/admin'} replace />

  const entrar = async (evento) => {
    evento.preventDefault()
    setEnviando(true)
    setError(null)
    try {
      await iniciarSesion({ correo, contrasena })
      navegar(state?.destino ?? '/admin', { replace: true })
    } catch (fallo) {
      setError(fallo)
    } finally {
      setEnviando(false)
    }
  }

  const totales = configuracion?.totales

  return (
    <div className="acceso">
      <div className="acceso__panel">
        <form className="acceso__form" onSubmit={entrar} noValidate>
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
              {configuracion?.datosInstitucionales?.nombrePortal ?? 'Turismo Itagüí'}
            </span>
          </Link>

          <h1 className="pnl__titulo" style={{ marginBottom: 8 }}>
            Panel administrativo
          </h1>
          <p className="pnl__bajada" style={{ marginBottom: 36 }}>
            Acceso exclusivo para funcionarios de la{' '}
            {configuracion?.datosInstitucionales?.dependencia ??
              'Secretaría de Turismo y Desarrollo Económico'}
            .
          </p>

          <div className="stack" style={{ gap: 18 }}>
            <label className="campo">
              <span className="campo__label">Correo institucional</span>
              <input
                type="email"
                required
                value={correo}
                onChange={(e) => setCorreo(e.target.value)}
                placeholder="nombre@itagui.gov.co"
                autoComplete="username"
                aria-invalid={Boolean(error) || undefined}
              />
            </label>
            <label className="campo">
              <span className="campo__label">Contraseña</span>
              <input
                type="password"
                required
                value={contrasena}
                onChange={(e) => setContrasena(e.target.value)}
                placeholder="••••••••"
                autoComplete="current-password"
                aria-invalid={Boolean(error) || undefined}
              />
            </label>
          </div>

          {/* El servidor no distingue entre «no existe» y «contraseña mala»: si
              lo hiciera, este formulario diría quién trabaja en la Alcaldía. */}
          {error ? (
            <p className="acceso__error" role="alert">
              <Icon name="alert" size={17} stroke={1.7} />
              {error.message}
            </p>
          ) : null}

          <div className="row" style={{ justifyContent: 'flex-end', margin: '20px 0 28px' }}>
            <Link to="/admin/recuperar" style={{ fontSize: 15, fontWeight: 500 }}>
              Olvidé mi contraseña
            </Link>
          </div>

          <button
            type="submit"
            className="btn btn--green btn--block"
            style={{ height: 56, fontSize: 17 }}
            disabled={enviando}
          >
            {enviando ? <Girador /> : null}
            {enviando ? 'Entrando…' : 'Entrar'}
          </button>

          <p className="t-small" style={{ marginTop: 24, fontSize: 14 }}>
            El acceso queda registrado en la bitácora de auditoría del municipio.
          </p>
        </form>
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
