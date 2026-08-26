import React from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from '@/app/App.jsx'
import { ProveedorMiRecorrido } from '@/planeacion/datos/MiRecorridoContexto.jsx'
import { ProveedorNavegacion } from '@/planeacion/datos/NavegacionContexto.jsx'
import { ProveedorPortal } from '@/compartido/datos/PortalContexto.jsx'
import { ProveedorSesion } from '@/administracion/datos/SesionContexto.jsx'

import '@/compartido/estilos/tokens.css'
import '@/compartido/estilos/base.css'
import '@/compartido/estilos/primitivas.css'
/// Va después de las primitivas: redefine el aspecto de algunos controles que
/// aquellas dejan con el del navegador.
import '@/compartido/estilos/controles.css'
import '@/compartido/estilos/responsive.css'

/**
 * Los contextos envuelven al router y no a una vista: lo que guardan
 * —configuración del portal, sesión del panel, sitios marcados y trayecto en
 * curso— tiene que sobrevivir a los cambios de página.
 *
 * `ProveedorSesion` va por fuera aunque sólo lo use el panel: al arrancar
 * intenta recuperar la sesión con la cookie de refresco, y eso tiene que pasar
 * una sola vez por carga, no cada vez que alguien entra a `/admin`.
 */
createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <ProveedorSesion>
        <ProveedorPortal>
          <ProveedorMiRecorrido>
            <ProveedorNavegacion>
              <App />
            </ProveedorNavegacion>
          </ProveedorMiRecorrido>
        </ProveedorPortal>
      </ProveedorSesion>
    </BrowserRouter>
  </React.StrictMode>,
)
