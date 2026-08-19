/**
 * Rutas del SEO. Cuelgan de la raiz, no de `/api`: un robot pide
 * `/sitemap.xml` y `/robots.txt` en esas direcciones exactas y en ninguna otra.
 *
 * Por eso tampoco pasan por el middleware de mantenimiento: durante una
 * ventana de mantenimiento el `robots.txt` es justo el archivo que tiene que
 * responder, para decir que no se indexe nada.
 */

import { Router } from 'express'

import asinc from '../../shared/utils/asincrono.js'
import * as controlador from './seo.controller.js'

export const rutasSeo = Router()

rutasSeo.get('/robots.txt', asinc(controlador.robots))
rutasSeo.get('/sitemap.xml', asinc(controlador.indice))
rutasSeo.get('/sitemap-:seccion.xml', asinc(controlador.seccion))

export default rutasSeo
