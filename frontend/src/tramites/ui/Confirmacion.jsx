import { useMemo } from 'react'
import { Link, useLocation } from 'react-router-dom'

import Icon from '@/compartido/ui/Icon.jsx'
import useSeo, { seoDePagina } from '@/compartido/datos/useSeo.js'
import '@/compartido/estilos/estado-pagina.css'

/**
 * 22 Confirmación.
 *
 * El radicado llega en el estado de la navegación, no en la URL: es el
 * identificador de un trámite personal y no tiene por qué acabar en el
 * historial del navegador ni en un enlace compartido por error.
 *
 * Como consecuencia, recargar esta página pierde el número. Por eso el texto
 * recuerda que también va por correo, que es la copia que de verdad perdura.
 */
export default function Confirmacion() {
  const { state } = useLocation()
  const radicado = state?.radicado
  const esPqrs = state?.tipo === 'pqrs'

  useSeo(
    useMemo(
      () =>
        seoDePagina({
          titulo: 'Solicitud recibida',
          descripcion: 'Confirmación de radicado de un trámite del portal de Turismo Itagüí.',
          ruta: '/confirmacion',
          indexable: false,
        }),
      [],
    ),
  )

  return (
    <div className="page">
      <section className="shell estado">
        <span className="estado__icono estado__icono--verde">
          <Icon name="checkCircle" size={44} stroke={1.6} />
        </span>
        <h1 className="estado__titulo">
          {esPqrs ? 'Radicamos tu PQRS' : 'Recibimos tu solicitud'}
        </h1>
        <p className="estado__texto">
          {esPqrs
            ? 'Te enviamos una copia al correo registrado. El plazo de respuesta lo fija la Ley 1755 de 2015 según el tipo de petición, y lo verás en ese correo.'
            : 'Te enviamos una copia al correo registrado. La verificación de un registro de sitio toma cinco días hábiles.'}
        </p>

        {radicado ? (
          <p className="radicado">
            <Icon name="file" size={20} stroke={1.6} style={{ color: 'var(--blue)' }} />
            Radicado <span className="radicado__num">{radicado}</span>
          </p>
        ) : (
          <p className="t-small" style={{ maxWidth: '48ch', marginTop: 24 }}>
            Si llegaste aquí desde un enlace, busca tu número de radicado en el correo de
            confirmación.
          </p>
        )}

        <div className="estado__acciones">
          {/* Con el radicado a mano, seguir el trámite es lo siguiente que se
              quiere hacer; el correo lleva al mismo sitio. */}
          {radicado ? (
            <Link
              to={`/consulta?radicado=${encodeURIComponent(radicado)}`}
              className="btn btn--green btn--lg"
            >
              Seguir el trámite
            </Link>
          ) : null}
          <Link to="/" className={`btn btn--lg ${radicado ? 'btn--ghost' : 'btn--green'}`}>
            Volver a la portada
          </Link>
          <Link to="/agenda" className="btn btn--ghost btn--lg">
            Ver la agenda del mes
          </Link>
        </div>
      </section>
    </div>
  )
}
