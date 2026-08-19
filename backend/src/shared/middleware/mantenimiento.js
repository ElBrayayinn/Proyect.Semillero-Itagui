/**
 * Modo mantenimiento.
 *
 * Con la bandera activa, las rutas publicas responden 503 con el aviso que se
 * escribio en el panel. Quedan fuera la salud del servicio, la autenticacion y
 * el panel: quien administra tiene que poder entrar justamente para apagar el
 * mantenimiento.
 */

import { ErrorMantenimiento } from '../errors/index.js'
import { estadoMantenimiento } from '../../modules/configuracion/configuracion.service.js'

const EXENTAS = [/^\/api\/salud/, /^\/api\/auth/, /^\/api\/admin/, /^\/almacen/]

export async function modoMantenimiento(req, _res, next) {
  try {
    // `req.path` es relativo al punto de montaje (`/api`), asi que la ruta
    // completa hay que leerla de `originalUrl`.
    const ruta = req.originalUrl.split('?')[0]
    if (EXENTAS.some((patron) => patron.test(ruta))) return next()

    const { activo, aviso } = await estadoMantenimiento()
    if (!activo) return next()

    next(new ErrorMantenimiento(aviso))
  } catch (error) {
    next(error)
  }
}

export default modoMantenimiento
