/**
 * Aplicacion Express.
 *
 * Aqui solo se arma la cadena de middleware y se montan los modulos. El
 * arranque del proceso (puerto, senales, comprobaciones) vive en `server.js`,
 * para poder importar `app` en las pruebas sin levantar un servidor.
 */

import express from 'express'
import helmet from 'helmet'
import cors from 'cors'
import compression from 'compression'
import cookieParser from 'cookie-parser'

import config from './config/index.js'
import { montarModulos } from './modules/index.js'
import { almacenamiento, RUTA_PUBLICA } from './shared/lib/almacenamiento.js'
import { limiteGeneral } from './shared/middleware/limites.js'
import { modoMantenimiento } from './shared/middleware/mantenimiento.js'
import { auditoriaAutomatica } from './shared/middleware/auditoria.js'
import { rutaNoEncontrada, manejadorErrores } from './shared/middleware/errores.js'

export const app = express()

/// Detras del proxy de la Alcaldia, para que `req.ip` sea la del ciudadano.
app.set('trust proxy', 1)
app.disable('x-powered-by')

app.use(
  helmet({
    // El portal sirve imagenes a un frontend en otro origen.
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    // La CSP la define el frontend, que es quien renderiza HTML.
    contentSecurityPolicy: false,
  }),
)

app.use(
  cors({
    origin(origen, listo) {
      /// Sin origen: curl, apps moviles o el propio servidor.
      if (!origen) return listo(null, true)
      if (config.origenesPermitidos.includes(origen)) return listo(null, true)
      listo(new Error(`Origen no permitido: ${origen}`))
    },
    credentials: true,
  }),
)

app.use(compression())
app.use(express.json({ limit: '1mb' }))
app.use(express.urlencoded({ extended: true, limit: '1mb' }))
app.use(cookieParser())

/// Archivos subidos: el disco local se sirve desde el mismo proceso.
if (config.almacenamiento.proveedor === 'local') {
  app.use(RUTA_PUBLICA, express.static(almacenamiento.raiz, { maxAge: '30d', immutable: true }))
}

app.use('/api', limiteGeneral)
app.use('/api', modoMantenimiento)
app.use('/api/admin', auditoriaAutomatica)

/** Salud del servicio: nunca se apaga por mantenimiento. */
app.get('/api/salud', (_req, res) => {
  res.json({
    estado: 'ok',
    portal: 'Turismo Itagüí',
    entorno: config.entorno,
    zonaHoraria: config.zonaHoraria,
    fecha: new Date().toISOString(),
  })
})

montarModulos(app)

app.use(rutaNoEncontrada)
app.use(manejadorErrores)

export default app
