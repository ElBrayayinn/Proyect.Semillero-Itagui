import { Routes, Route } from 'react-router-dom'

import LayoutPublico from '@/navegacion/ui/LayoutPublico.jsx'
import LayoutAdmin from '@/navegacion/ui/LayoutAdmin.jsx'
import DesplazarArriba from '@/compartido/ui/DesplazarArriba.jsx'
import MapaDelSitio from '@/navegacion/ui/MapaDelSitio.jsx'
import MenuCompleto from '@/navegacion/ui/MenuCompleto.jsx'

import Portada from '@/portada/ui/Portada.jsx'

import Explorador from '@/sitios/ui/Explorador.jsx'
import FichaSitio from '@/sitios/ui/FichaSitio.jsx'
import MapaSitios from '@/sitios/ui/MapaSitios.jsx'

import ListaRecorridos from '@/recorridos/ui/ListaRecorridos.jsx'
import DetalleRecorrido from '@/recorridos/ui/DetalleRecorrido.jsx'

import Agenda from '@/agenda/ui/Agenda.jsx'
import DetalleEvento from '@/agenda/ui/DetalleEvento.jsx'

import ConoceItagui from '@/ciudad/ui/ConoceItagui.jsx'
import Galeria from '@/ciudad/ui/Galeria.jsx'

import PlaneaVisita from '@/planeacion/ui/PlaneaVisita.jsx'
import MiRecorrido from '@/planeacion/ui/MiRecorrido.jsx'

import DormirYComer from '@/alojamiento/ui/DormirYComer.jsx'

import Buscar from '@/busqueda/ui/Buscar.jsx'

import RegistrarSitio from '@/tramites/ui/RegistrarSitio.jsx'
import Contacto from '@/tramites/ui/Contacto.jsx'
import Confirmacion from '@/tramites/ui/Confirmacion.jsx'
import ConsultarTramite from '@/tramites/ui/ConsultarTramite.jsx'

import BajaBoletin from '@/compartido/ui/BajaBoletin.jsx'

import Carga from '@/estados/ui/Carga.jsx'
import NoEncontrado from '@/estados/ui/NoEncontrado.jsx'

import FichaHeader from '@/sistema-diseno/ui/FichaHeader.jsx'
import FichaSubnav from '@/sistema-diseno/ui/FichaSubnav.jsx'
import FichaBuscador from '@/sistema-diseno/ui/FichaBuscador.jsx'
import IndicePantallas from '@/sistema-diseno/ui/IndicePantallas.jsx'

import Acceso from '@/administracion/ui/Acceso.jsx'
import Recuperar from '@/administracion/ui/Recuperar.jsx'
import NuevaContrasena from '@/administracion/ui/NuevaContrasena.jsx'
import MiCuenta from '@/administracion/ui/MiCuenta.jsx'
import Resumen from '@/administracion/ui/Resumen.jsx'
import Anuncios from '@/administracion/ui/Anuncios.jsx'
import SitiosAdmin from '@/administracion/ui/SitiosAdmin.jsx'
import EditorSitio from '@/administracion/ui/EditorSitio.jsx'
import Solicitudes from '@/administracion/ui/Solicitudes.jsx'
import Verificacion from '@/administracion/ui/Verificacion.jsx'
import EventosAdmin from '@/administracion/ui/EventosAdmin.jsx'
import EditorEvento from '@/administracion/ui/EditorEvento.jsx'
import RecorridosAdmin from '@/administracion/ui/RecorridosAdmin.jsx'
import Multimedia from '@/administracion/ui/Multimedia.jsx'
import Pqrs from '@/administracion/ui/Pqrs.jsx'
import DetallePqrs from '@/administracion/ui/DetallePqrs.jsx'
import Moderacion from '@/administracion/ui/Moderacion.jsx'
import Usuarios from '@/administracion/ui/Usuarios.jsx'
import Estadisticas from '@/administracion/ui/Estadisticas.jsx'
import Configuracion from '@/administracion/ui/Configuracion.jsx'
import Auditoria from '@/administracion/ui/Auditoria.jsx'
import Contenido from '@/administracion/ui/Contenido.jsx'

/**
 * Único mapa de rutas del portal. Se mantiene en un solo archivo a propósito:
 * es la vista de pájaro del sitio y las rutas van agrupadas por dominio, en el
 * mismo orden que las carpetas de `src/`.
 */
export default function App() {
  return (
    <>
      <DesplazarArriba />
      <Routes>
        {/* Las pantallas de acceso no llevan el marco administrativo: se
            entra a ellas sin sesión, y a las dos últimas desde un correo. */}
        <Route path="/admin/acceso" element={<Acceso />} />
        <Route path="/admin/recuperar" element={<Recuperar />} />
        <Route path="/admin/restablecer/:token" element={<NuevaContrasena modo="restablecer" />} />
        <Route path="/admin/invitacion/:token" element={<NuevaContrasena modo="invitacion" />} />

        <Route element={<LayoutAdmin />}>
          <Route path="/admin" element={<Resumen />} />
          <Route path="/admin/anuncios" element={<Anuncios />} />
          <Route path="/admin/sitios" element={<SitiosAdmin />} />
          <Route path="/admin/sitios/:slug" element={<EditorSitio />} />
          <Route path="/admin/solicitudes" element={<Solicitudes />} />
          <Route path="/admin/solicitudes/:id" element={<Verificacion />} />
          <Route path="/admin/eventos" element={<EventosAdmin />} />
          <Route path="/admin/eventos/:slug" element={<EditorEvento />} />
          <Route path="/admin/recorridos" element={<RecorridosAdmin />} />
          <Route path="/admin/multimedia" element={<Multimedia />} />
          <Route path="/admin/moderacion" element={<Moderacion />} />
          <Route path="/admin/pqrs" element={<Pqrs />} />
          <Route path="/admin/pqrs/:id" element={<DetallePqrs />} />
          <Route path="/admin/usuarios" element={<Usuarios />} />
          <Route path="/admin/estadisticas" element={<Estadisticas />} />
          <Route path="/admin/configuracion" element={<Configuracion />} />
          <Route path="/admin/contenido" element={<Contenido />} />
          <Route path="/admin/auditoria" element={<Auditoria />} />
          <Route path="/admin/mi-cuenta" element={<MiCuenta />} />
        </Route>

        <Route element={<LayoutPublico />}>
          <Route index element={<Portada />} />

          <Route path="/sitios" element={<Explorador />} />
          <Route path="/sitios/:slug" element={<FichaSitio />} />
          <Route path="/mapa" element={<MapaSitios />} />

          <Route path="/recorridos" element={<ListaRecorridos />} />
          <Route path="/recorridos/:slug" element={<DetalleRecorrido />} />

          <Route path="/agenda" element={<Agenda />} />
          <Route path="/agenda/:slug" element={<DetalleEvento />} />

          <Route path="/conoce" element={<ConoceItagui />} />
          <Route path="/galeria" element={<Galeria />} />

          <Route path="/planea" element={<PlaneaVisita />} />
          {/* Con código se abre el plan guardado en el servidor; sin él, el que
              este navegador tenga en marcha. */}
          <Route path="/mi-recorrido" element={<MiRecorrido />} />
          <Route path="/mi-recorrido/:codigo" element={<MiRecorrido />} />

          <Route path="/dormir-y-comer" element={<DormirYComer />} />

          <Route path="/buscar" element={<Buscar />} />

          <Route path="/registrar" element={<RegistrarSitio />} />
          <Route path="/contacto" element={<Contacto />} />
          <Route path="/confirmacion" element={<Confirmacion />} />
          {/* La prometen los correos de confirmación de los dos trámites. */}
          <Route path="/consulta" element={<ConsultarTramite />} />
          {/* Destino del enlace «darse de baja» de los correos del boletín. */}
          <Route path="/boletin/baja" element={<BajaBoletin />} />

          <Route path="/mapa-del-sitio" element={<MapaDelSitio />} />
          <Route path="/menu" element={<MenuCompleto />} />

          <Route path="/carga" element={<Carga />} />

          <Route path="/componentes/header" element={<FichaHeader />} />
          <Route path="/componentes/subnav" element={<FichaSubnav />} />
          <Route path="/componentes/buscador" element={<FichaBuscador />} />
          <Route path="/pantallas" element={<IndicePantallas />} />

          <Route path="*" element={<NoEncontrado />} />
        </Route>
      </Routes>
    </>
  )
}
