/* Prueba de humo sin navegador: renderiza cada ruta en el servidor y avisa si
   alguna revienta o sale vacía. Se ejecuta con `npm run humo`. */
import { renderToString } from 'react-dom/server'
import { StaticRouter } from 'react-router-dom/server'
import App from '@/app/App.jsx'

const RUTAS = [
  '/',
  '/sitios',
  '/sitios/parque-ditaires',
  '/sitios/alto-de-manzanillo',
  '/mapa',
  '/recorridos',
  '/recorridos/itagui-de-puertas-abiertas',
  '/recorridos/la-ruta-del-sabor-sur',
  '/agenda',
  '/agenda/noche-de-trova-en-el-atrio',
  '/agenda/mercado-campesino',
  '/conoce',
  '/planea',
  '/dormir-y-comer',
  '/registrar',
  '/buscar',
  '/contacto',
  '/galeria',
  '/mapa-del-sitio',
  '/menu',
  '/mi-recorrido',
  '/confirmacion',
  '/carga',
  '/ruta-que-no-existe',
  '/componentes/header',
  '/componentes/subnav',
  '/componentes/buscador',
  '/pantallas',
  '/admin/acceso',
  '/admin',
  '/admin/anuncios',
  '/admin/sitios',
  '/admin/sitios/parque-ditaires',
  '/admin/sitios/nuevo',
  '/admin/solicitudes',
  '/admin/solicitudes/2026-TUR-004182',
  '/admin/eventos',
  '/admin/eventos/noche-de-trova-en-el-atrio',
  '/admin/eventos/nuevo',
  '/admin/recorridos',
  '/admin/multimedia',
  '/admin/pqrs',
  '/admin/usuarios',
  '/admin/estadisticas',
  '/admin/configuracion',
]

export function run() {
  const errores = []
  let ok = 0

  for (const ruta of RUTAS) {
    try {
      const html = renderToString(
        <StaticRouter location={ruta}>
          <App />
        </StaticRouter>,
      )
      if (!html || html.length < 200) errores.push(`${ruta} → render vacío (${html.length} bytes)`)
      else ok++
    } catch (e) {
      errores.push(`${ruta} → ${e.message}`)
    }
  }

  return { total: RUTAS.length, ok, errores }
}
