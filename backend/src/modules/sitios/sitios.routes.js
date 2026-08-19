/**
 * Rutas publicas del inventario.
 *
 * Este modulo publica cuatro puertas distintas al mismo inventario, porque el
 * diseno tiene cuatro vistas distintas: el explorador de sitios, la capa del
 * mapa, «donde dormir» y «donde comer».
 */

import { Router } from 'express'

import asinc from '../../shared/utils/asincrono.js'
import validar from '../../shared/middleware/validar.js'
import { rutasResenasDeSitio } from '../resenas/resenas.routes.js'
import * as controlador from './sitios.controller.js'
import * as esquemas from './sitios.validators.js'

export const rutasSitios = Router()

rutasSitios.get('/', validar({ consulta: esquemas.esquemaListado }), asinc(controlador.listar))

/// Antes de `/:slug`, para que «comunas» no se lea como el slug de un sitio.
rutasSitios.get('/comunas', asinc(controlador.comunas))

rutasSitios.get('/:slug', validar({ params: esquemas.esquemaSlug }), asinc(controlador.ficha))

rutasSitios.get(
  '/:slug/cercanos',
  validar({ params: esquemas.esquemaSlug, consulta: esquemas.esquemaCercanos }),
  asinc(controlador.cercanos),
)

rutasSitios.use('/:slug/resenas', rutasResenasDeSitio)

/** Capa ligera del mapa: /api/mapa/sitios */
export const rutasMapa = Router()
rutasMapa.get('/sitios', asinc(controlador.mapa))

/** Vista «Dónde dormir»: /api/alojamiento */
export const rutasAlojamiento = Router()
rutasAlojamiento.get(
  '/',
  validar({ consulta: esquemas.esquemaAlojamiento }),
  asinc(controlador.alojamiento),
)

/** Vista «Dónde comer»: /api/gastronomia */
export const rutasGastronomia = Router()
rutasGastronomia.get(
  '/',
  validar({ consulta: esquemas.esquemaGastronomia }),
  asinc(controlador.gastronomia),
)

export default rutasSitios
