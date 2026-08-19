/**
 * Guardas de ruta por capacidad.
 *
 * Es la primera barrera, no la ultima: el service vuelve a exigir la capacidad
 * con `exigir()` porque hay decisiones que solo el conoce (por ejemplo, que
 * cambiar el estado de un sitio a PUBLICADO exige `sitios.publicar` mientras
 * que guardarlo como borrador no).
 */

import { puede, CAPACIDADES } from '../lib/permisos.js'
import { ErrorNoAutenticado, ErrorSinPermiso } from '../errors/index.js'

/**
 * Exige al menos una de las capacidades indicadas.
 * @param {...keyof CAPACIDADES} capacidades
 */
export function exigeCapacidad(...capacidades) {
  return (req, _res, next) => {
    if (!req.usuario) return next(new ErrorNoAutenticado())
    if (capacidades.some((c) => puede(req.usuario.rol, c))) return next()

    const accion = CAPACIDADES[capacidades[0]] ?? 'realizar esta acción'
    next(new ErrorSinPermiso(`Tu rol no permite ${accion}`, { capacidades }))
  }
}

/** Atajo para rutas exclusivas del administrador. */
export const soloAdmin = exigeCapacidad('usuarios.gestionar')
