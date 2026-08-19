import { useState } from 'react'

import Icon from '@/compartido/ui/Icon.jsx'
import useAccion from '@/compartido/datos/useAccion.js'
import { Girador } from '@/estados/ui/Esqueleto.jsx'
import ReglasContrasena from './ReglasContrasena.jsx'
import useSesion from '../datos/SesionContexto.jsx'
import { cambiarContrasena, contrasenaValida } from '../datos/acceso.js'
import '../estilos/panel.css'

const ROLES = {
  ADMIN: 'Administrador',
  EDITOR: 'Editor',
  VERIFICADOR: 'Verificador',
  CONSULTA: 'Consulta',
}

/**
 * 39 Mi cuenta.
 *
 * Cambiar la contraseña sin pasar por «la olvidé» es lo que se hace cuando se
 * sospecha que alguien la vio, y en ese caso no conviene un rodeo por el
 * correo. Se pide la actual porque una sesión abierta en un equipo prestado no
 * debería bastar para dejar fuera a su dueño.
 */
export default function MiCuenta() {
  const { usuario } = useSesion()

  const [actual, setActual] = useState('')
  const [nueva, setNueva] = useState('')
  const [repetida, setRepetida] = useState('')

  const envio = useAccion(cambiarContrasena)

  const coinciden = nueva.length > 0 && nueva === repetida
  const listo = actual.length > 0 && contrasenaValida(nueva) && coinciden

  const enviar = async (evento) => {
    evento.preventDefault()
    if (await envio.ejecutar(actual, nueva)) {
      setActual('')
      setNueva('')
      setRepetida('')
    }
  }

  return (
    <div className="pnl">
      <div className="pnl__head">
        <div>
          <h1 className="pnl__titulo">Mi cuenta</h1>
          <p className="pnl__bajada">
            {usuario?.nombreCompleto} · {ROLES[usuario?.rol] ?? usuario?.rol}
            {usuario?.dependencia ? ` · ${usuario.dependencia}` : ''}
          </p>
        </div>
      </div>

      <div className="pnl__dos">
        <form className="panel" onSubmit={enviar} noValidate>
          <div className="panel__head">
            <h2 className="panel__titulo">Cambiar la contraseña</h2>
          </div>
          <div className="panel__cuerpo editor__campos">
            {envio.error ? (
              <p className="pnl__aviso" role="alert">
                <Icon name="alert" size={17} stroke={1.7} />
                <span>{envio.error.message}</span>
              </p>
            ) : envio.resultado ? (
              <p className="pnl__aviso" role="status">
                <Icon name="checkCircle" size={17} stroke={1.7} />
                <span>
                  {envio.resultado.mensaje ?? 'Contraseña cambiada. La próxima vez usa la nueva.'}
                </span>
              </p>
            ) : null}

            <label className="campo">
              <span className="campo__label">Contraseña actual</span>
              <input
                type="password"
                required
                value={actual}
                onChange={(e) => setActual(e.target.value)}
                autoComplete="current-password"
                aria-invalid={Boolean(envio.detalles?.contrasenaActual) || undefined}
              />
              {envio.detalles?.contrasenaActual ? (
                <span className="campo__error">{envio.detalles.contrasenaActual}</span>
              ) : null}
            </label>

            <label className="campo">
              <span className="campo__label">Contraseña nueva</span>
              <input
                type="password"
                required
                value={nueva}
                onChange={(e) => setNueva(e.target.value)}
                autoComplete="new-password"
                aria-invalid={Boolean(envio.detalles?.contrasenaNueva) || undefined}
              />
              {envio.detalles?.contrasenaNueva ? (
                <span className="campo__error">{envio.detalles.contrasenaNueva}</span>
              ) : null}
            </label>

            <ReglasContrasena valor={nueva} />

            <label className="campo">
              <span className="campo__label">Repite la contraseña nueva</span>
              <input
                type="password"
                required
                value={repetida}
                onChange={(e) => setRepetida(e.target.value)}
                autoComplete="new-password"
                aria-invalid={repetida.length > 0 && !coinciden ? true : undefined}
              />
              {repetida.length > 0 && !coinciden ? (
                <span className="campo__error">Las dos contraseñas no coinciden</span>
              ) : null}
            </label>

            <div>
              <button
                type="submit"
                className="btn btn--green btn--sm"
                disabled={envio.enCurso || !listo}
              >
                {envio.enCurso ? <Girador /> : null}
                Guardar la contraseña
              </button>
            </div>
          </div>
        </form>

        <div className="panel">
          <div className="panel__head">
            <h2 className="panel__titulo">Tus permisos</h2>
          </div>
          <div className="panel__cuerpo">
            <p className="t-small" style={{ marginBottom: 16 }}>
              Los concede el rol, no se ajustan cuenta por cuenta. Para cambiarlos hace falta un
              administrador.
            </p>
            <div className="chips">
              {(usuario?.capacidades ?? []).map((c) => (
                <span className="chip chip--plano" key={c}>
                  {c}
                </span>
              ))}
            </div>
            <p className="t-small" style={{ fontSize: 13, marginTop: 18 }}>
              Último acceso:{' '}
              {usuario?.ultimoAcceso
                ? new Date(usuario.ultimoAcceso).toLocaleString('es-CO', {
                    day: 'numeric',
                    month: 'long',
                    hour: 'numeric',
                    minute: '2-digit',
                  })
                : 'este es el primero'}
              .
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
