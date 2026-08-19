import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'

import Icon from '@/compartido/ui/Icon.jsx'
import useAccion from '@/compartido/datos/useAccion.js'
import { Girador } from '@/estados/ui/Esqueleto.jsx'
import MarcoAcceso from './MarcoAcceso.jsx'
import ReglasContrasena from './ReglasContrasena.jsx'
import useSesion from '../datos/SesionContexto.jsx'
import { aceptarInvitacion, restablecerContrasena, contrasenaValida } from '../datos/acceso.js'

/**
 * Elegir contraseña desde un enlace de correo.
 *
 * Cubre los dos casos porque el trámite es el mismo —llegar con un token y
 * salir con la sesión abierta—: activar una cuenta recién invitada y
 * restablecer la de quien la olvidó. Sólo cambian los textos y el endpoint.
 *
 * Nadie más elige la contraseña de nadie: el panel invita, pero quien recibe
 * el correo es quien la escribe. Si un tercero la conociera, la bitácora de
 * auditoría dejaría de decir quién hizo cada cosa.
 *
 * @param {{modo: 'invitacion'|'restablecer'}} props
 */
export default function NuevaContrasena({ modo }) {
  const { token } = useParams()
  const navegar = useNavigate()
  const { adoptarSesion } = useSesion()

  const [contrasena, setContrasena] = useState('')
  const [repetida, setRepetida] = useState('')

  const esInvitacion = modo === 'invitacion'
  const envio = useAccion(esInvitacion ? aceptarInvitacion : restablecerContrasena)

  const coinciden = contrasena.length > 0 && contrasena === repetida
  const listo = contrasenaValida(contrasena) && coinciden

  const enviar = async (evento) => {
    evento.preventDefault()
    const respuesta = await envio.ejecutar(token, contrasena)
    if (!respuesta) return
    /// El servidor devuelve credenciales: se entra directo, sin pasar por el
    /// formulario de acceso a escribir lo que se acaba de teclear.
    adoptarSesion(respuesta)
    navegar('/admin', { replace: true })
  }

  return (
    <MarcoAcceso
      titulo={esInvitacion ? 'Activa tu cuenta' : 'Crea una contraseña nueva'}
      bajada={
        esInvitacion
          ? 'Elige la contraseña con la que entrarás al panel. Sólo tú la conoces.'
          : 'Escribe la contraseña nueva. El enlace que usaste deja de servir en cuanto la guardes.'
      }
    >
      <form onSubmit={enviar} noValidate>
        <div className="stack" style={{ gap: 18 }}>
          <label className="campo">
            <span className="campo__label">Contraseña</span>
            <input
              type="password"
              required
              value={contrasena}
              onChange={(e) => setContrasena(e.target.value)}
              placeholder="••••••••••"
              autoComplete="new-password"
              aria-invalid={Boolean(envio.detalles?.contrasena) || undefined}
            />
            {envio.detalles?.contrasena ? (
              <span className="campo__error">{envio.detalles.contrasena}</span>
            ) : null}
          </label>

          <ReglasContrasena valor={contrasena} />

          <label className="campo">
            <span className="campo__label">Repite la contraseña</span>
            <input
              type="password"
              required
              value={repetida}
              onChange={(e) => setRepetida(e.target.value)}
              placeholder="••••••••••"
              autoComplete="new-password"
              aria-invalid={repetida.length > 0 && !coinciden ? true : undefined}
            />
            {repetida.length > 0 && !coinciden ? (
              <span className="campo__error">Las dos contraseñas no coinciden</span>
            ) : null}
          </label>
        </div>

        {/* Un token caducado o ya usado se responde aquí: es el fallo más
            probable, porque estos enlaces se guardan y se abren días después. */}
        {envio.error && !envio.detalles?.contrasena ? (
          <p className="acceso__error" role="alert">
            <Icon name="alert" size={17} stroke={1.7} />
            {envio.error.message}
          </p>
        ) : null}

        <button
          type="submit"
          className="btn btn--green btn--block"
          style={{ height: 56, fontSize: 17, marginTop: 28 }}
          disabled={envio.enCurso || !listo}
        >
          {envio.enCurso ? <Girador /> : null}
          {envio.enCurso ? 'Guardando…' : esInvitacion ? 'Activar mi cuenta' : 'Guardar y entrar'}
        </button>

        <div className="row" style={{ justifyContent: 'center', marginTop: 22 }}>
          <Link to="/admin/recuperar" style={{ fontSize: 15, fontWeight: 500 }}>
            El enlace ya no sirve, envíame otro
          </Link>
        </div>
      </form>
    </MarcoAcceso>
  )
}
