import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

import Icon from '@/compartido/ui/Icon.jsx'

/**
 * Recuperar un plan por su código.
 *
 * El plan no vive en ninguna cuenta: el código de ocho caracteres *es* la
 * credencial y el enlace. Quien cierre la pestaña, cambie de teléfono o reciba
 * el código dictado por alguien necesita una casilla donde escribirlo; sin ella
 * el código impreso en el PDF no sirve para nada.
 *
 * El formato se comprueba aquí con el mismo patrón que exige la API, para no
 * gastar una ida al servidor en un código a medio escribir. Que exista o no ya
 * es cosa del servidor, y lo dice «Mi recorrido».
 */

/** Alfabeto del código: sin O ni 0, sin I ni 1, para que se pueda dictar. */
const FORMATO = /^[A-Z0-9]{6,12}$/

export default function BuscarPlan({ titulo = '¿Ya tienes un código?', nota }) {
  const [codigo, setCodigo] = useState('')
  const navegar = useNavigate()

  /// Se acepta pegado con espacios o guiones: el código viaja por WhatsApp.
  const limpio = codigo.toUpperCase().replace(/[^A-Z0-9]/g, '')
  const valido = FORMATO.test(limpio)

  const enviar = (evento) => {
    evento.preventDefault()
    if (valido) navegar(`/mi-recorrido/${limpio}`)
  }

  return (
    <form className="asideCard" onSubmit={enviar} noValidate>
      <p className="asideCard__titulo">{titulo}</p>
      <p className="t-small" style={{ marginBottom: 16 }}>
        {nota ??
          'Escríbelo y abrimos tu plan con sus horas y su ruta. Está en el PDF y en el correo.'}
      </p>
      <label className="campo">
        <span className="sr-only">Código del plan</span>
        <input
          type="text"
          value={codigo}
          onChange={(e) => setCodigo(e.target.value)}
          placeholder="ABCD2345"
          maxLength={14}
          autoComplete="off"
          spellCheck={false}
          style={{ textTransform: 'uppercase', letterSpacing: '0.12em' }}
          aria-label="Código del plan"
        />
      </label>
      <button
        type="submit"
        className="btn btn--ghost btn--block"
        style={{ marginTop: 14 }}
        disabled={!valido}
      >
        <Icon name="search" size={17} stroke={1.8} />
        Abrir el plan
      </button>
    </form>
  )
}
