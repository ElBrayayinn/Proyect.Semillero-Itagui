import { useState } from 'react'
import { Link } from 'react-router-dom'

import Icon from '@/compartido/ui/Icon.jsx'
import useAccion from '@/compartido/datos/useAccion.js'
import { Girador } from '@/estados/ui/Esqueleto.jsx'
import MarcoAcceso from './MarcoAcceso.jsx'
import { pedirRecuperacion } from '../datos/acceso.js'

/**
 * Recuperar el acceso al panel.
 *
 * Al enviar dice siempre lo mismo, exista o no la cuenta. Un «ese correo no
 * está registrado» convertiría el formulario en una lista de quién trabaja en
 * la Secretaría, y esa lista es justo lo que busca quien prepara un correo de
 * suplantación.
 */
export default function Recuperar() {
  const [correo, setCorreo] = useState('')
  const envio = useAccion(pedirRecuperacion)

  const enviar = (evento) => {
    evento.preventDefault()
    envio.ejecutar(correo.trim())
  }

  if (envio.resultado) {
    return (
      <MarcoAcceso
        titulo="Revisa tu correo"
        bajada={
          envio.resultado.mensaje ??
          'Si el correo corresponde a una cuenta del panel, te enviamos el enlace para restablecer la contraseña.'
        }
      >
        <p className="t-small" style={{ marginBottom: 28 }}>
          El enlace caduca en una hora. Si no llega, revisa la carpeta de correo no deseado.
        </p>
        <Link to="/admin/acceso" className="btn btn--ghost btn--block" style={{ height: 54 }}>
          Volver al acceso
        </Link>
      </MarcoAcceso>
    )
  }

  return (
    <MarcoAcceso
      titulo="Recuperar el acceso"
      bajada="Escribe tu correo institucional y te enviamos un enlace para crear una contraseña nueva."
    >
      <form onSubmit={enviar} noValidate>
        <label className="campo">
          <span className="campo__label">Correo institucional</span>
          <input
            type="email"
            required
            value={correo}
            onChange={(e) => setCorreo(e.target.value)}
            placeholder="nombre@itagui.gov.co"
            autoComplete="username"
            aria-invalid={Boolean(envio.detalles?.correo) || undefined}
          />
          {envio.detalles?.correo ? (
            <span className="campo__error">{envio.detalles.correo}</span>
          ) : null}
        </label>

        {envio.error && !envio.detalles ? (
          <p className="acceso__error" role="alert">
            <Icon name="alert" size={17} stroke={1.7} />
            {envio.error.message}
          </p>
        ) : null}

        <button
          type="submit"
          className="btn btn--green btn--block"
          style={{ height: 56, fontSize: 17, marginTop: 28 }}
          disabled={envio.enCurso || !correo.trim()}
        >
          {envio.enCurso ? <Girador /> : null}
          {envio.enCurso ? 'Enviando…' : 'Enviar el enlace'}
        </button>

        <div className="row" style={{ justifyContent: 'center', marginTop: 22 }}>
          <Link to="/admin/acceso" style={{ fontSize: 15, fontWeight: 500 }}>
            Volver al acceso
          </Link>
        </div>
      </form>
    </MarcoAcceso>
  )
}
