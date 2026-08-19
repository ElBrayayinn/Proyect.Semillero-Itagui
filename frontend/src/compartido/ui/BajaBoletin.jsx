import { useMemo } from 'react'
import { Link, useSearchParams } from 'react-router-dom'

import Icon from '@/compartido/ui/Icon.jsx'
import useSeo, { seoDePagina } from '@/compartido/datos/useSeo.js'
import '@/compartido/estilos/estado-pagina.css'

/**
 * Confirmación de la baja del boletín.
 *
 * A esta página se llega desde el enlace del correo: el servidor ya dio de baja
 * la suscripción y redirige aquí. No hay nada que confirmar ni ningún botón que
 * pulsar, y es a propósito: una pantalla intermedia con un «¿seguro?» consigue
 * que la gente marque el correo como spam en vez de darse de baja.
 */
export default function BajaBoletin() {
  const [parametros] = useSearchParams()
  const correo = parametros.get('correo')

  useSeo(
    useMemo(
      () =>
        seoDePagina({
          titulo: 'Baja del boletín',
          descripcion: 'Confirmación de cancelación del boletín semanal de Turismo Itagüí.',
          ruta: '/boletin/baja',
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
        <h1 className="estado__titulo">Ya no recibirás el boletín</h1>
        <p className="estado__texto">
          {correo ? `Dimos de baja ${correo}. ` : ''}
          No volveremos a escribirte los lunes. Si cambias de idea, puedes suscribirte otra vez
          desde la agenda.
        </p>

        <div className="estado__acciones">
          <Link to="/agenda" className="btn btn--green btn--lg">
            Ver la agenda
          </Link>
          <Link to="/" className="btn btn--ghost btn--lg">
            Volver a la portada
          </Link>
        </div>
      </section>
    </div>
  )
}
