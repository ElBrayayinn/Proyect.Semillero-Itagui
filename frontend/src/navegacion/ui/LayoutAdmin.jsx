import { NavLink, Link, Navigate, Outlet, useLocation } from 'react-router-dom'

import Icon from '@/compartido/ui/Icon.jsx'
import { Girador } from '@/estados/ui/Esqueleto.jsx'
import useSesion from '@/administracion/datos/SesionContexto.jsx'
import { ADMIN_NAV, inicialesDe } from '../datos/navegacion.js'
import '../estilos/layout-admin.css'

/** Nombre legible de cada rol, para el subtítulo del avatar. */
const ROLES = {
  ADMIN: 'Administración',
  EDITOR: 'Edición de contenidos',
  VERIFICADOR: 'Verificación en campo',
  CONSULTA: 'Solo consulta',
}

/**
 * Marco del panel administrativo.
 *
 * Es también la puerta: sin sesión no se entra, y quien llegue a una URL del
 * panel sin haber entrado es redirigido al acceso con la ruta que buscaba
 * guardada, para volver ahí después de identificarse.
 *
 * El menú se recorta por capacidad. La comprobación de verdad la hace el
 * servidor en cada llamada; ocultar aquí lo que no se puede usar es cortesía,
 * no seguridad.
 */
export default function AdminLayout() {
  const { usuario, comprobando, autenticado, cerrarSesion } = useSesion()
  const ubicacion = useLocation()

  // Mientras se recupera la sesión con la cookie de refresco no se puede decidir
  // nada: redirigir aquí expulsaría a quien sí tiene sesión cada vez que recarga.
  if (comprobando) {
    return (
      <div className="admin admin--cargando">
        <Girador />
        <p className="t-small">Comprobando tu sesión…</p>
      </div>
    )
  }

  if (!autenticado) {
    return <Navigate to="/admin/acceso" replace state={{ destino: ubicacion.pathname }} />
  }

  const visibles = ADMIN_NAV.filter(
    (item) => item.separador || !item.capacidad || usuario.capacidades?.includes(item.capacidad),
  )

  return (
    <div className="admin">
      <aside className="adminNav">
        <div className="adminNav__marca">
          <span className="adminNav__mark">
            <Icon name="logo" size={16} stroke={2} />
          </span>
          <span className="stack" style={{ lineHeight: 1.2, minWidth: 0 }}>
            <span className="adminNav__titulo">Turismo Itagüí</span>
            <span className="adminNav__sub">Panel administrativo</span>
          </span>
        </div>

        <nav className="adminNav__lista" aria-label="Panel administrativo">
          {visibles.map((item, i) =>
            item.separador ? (
              <span className="adminNav__sep" key={`sep${i}`} />
            ) : (
              <NavLink
                key={item.key}
                to={item.to}
                end={item.end}
                className={({ isActive }) => `adminNav__item ${isActive ? 'is-activo' : ''}`}
              >
                <Icon name={item.icon} size={18} stroke={1.6} />
                <span style={{ flex: 1 }}>{item.label}</span>
              </NavLink>
            ),
          )}
        </nav>

        <div className="adminNav__pie">
          <Link to="/" className="adminNav__item">
            <Icon name="arrowUpRight" size={18} stroke={1.6} />
            <span style={{ flex: 1 }}>Ver el portal</span>
          </Link>

          <div className="adminNav__usuario">
            {/* El nombre lleva a la propia cuenta: es donde se cambia la
                contraseña sin tener que pasar por «la olvidé». */}
            <Link
              to="/admin/mi-cuenta"
              className="row"
              style={{ gap: 10, flex: 1, minWidth: 0, color: 'inherit' }}
            >
              <span className="adminNav__avatar">{inicialesDe(usuario.nombreCompleto)}</span>
              <span className="stack" style={{ flex: 1, lineHeight: 1.25, minWidth: 0 }}>
                <span className="adminNav__usuarioNombre">{usuario.nombreCompleto}</span>
                <span className="adminNav__sub">
                  {usuario.dependencia ?? ROLES[usuario.rol] ?? usuario.rol}
                </span>
              </span>
            </Link>
            <button
              type="button"
              className="adminNav__salir"
              aria-label="Cerrar sesión"
              onClick={cerrarSesion}
            >
              <Icon name="logout" size={16} />
            </button>
          </div>
        </div>
      </aside>

      <div className="adminMain">
        <Outlet />
      </div>
    </div>
  )
}
