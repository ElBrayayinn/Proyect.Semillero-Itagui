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
import { disponible as arcgisDisponible, obtenerTokenBasemap } from '../rutas/rutas.arcgis.js'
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

/**
 * Token del basemap vectorial de ArcGIS: /api/mapa/token
 *
 * Lo consume el mapa de navegación en vivo (MapLibre). Sin credenciales de
 * ArcGIS configuradas se responde 204 y el cliente cae a un basemap vectorial
 * de respaldo (CARTO) — el mismo criterio de degradación que ya usa el
 * ruteo cuando ArcGIS no está disponible.
 */
rutasMapa.get(
  '/token',
  asinc(async (_req, res) => {
    if (!arcgisDisponible()) return res.status(204).end()
    try {
      const { token, expiraEn } = await obtenerTokenBasemap()
      // Cache corto en el navegador: no hace falta pedirlo en cada montaje del mapa.
      res.set('Cache-Control', 'private, max-age=300')
      return res.json({ token, expiraEn })
    } catch (error) {
      console.warn('[mapa] No se pudo obtener el token de basemap de ArcGIS:', error.message)
      return res.status(204).end()
    }
  }),
)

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
