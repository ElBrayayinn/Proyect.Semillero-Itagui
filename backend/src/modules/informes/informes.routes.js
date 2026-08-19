/** Rutas de informes y exportaciones: /api/admin */

import { Router } from 'express'

import asinc from '../../shared/utils/asincrono.js'
import validar from '../../shared/middleware/validar.js'
import { autenticar } from '../../shared/middleware/autenticacion.js'
import { exigeCapacidad } from '../../shared/middleware/permisos.js'
import * as controlador from './informes.controller.js'
import * as esquemas from './informes.validators.js'

/** Catálogo y generación: /api/admin/informes */
export const rutasInformes = Router()

rutasInformes.use(autenticar, exigeCapacidad('informes.generar'))

rutasInformes.get('/', asinc(controlador.disponibles))

rutasInformes.post('/', validar({ cuerpo: esquemas.esquemaGenerar }), asinc(controlador.generar))

/** Descargas directas: /api/admin/exportar */
export const rutasExportar = Router()

rutasExportar.use(autenticar, exigeCapacidad('informes.generar'))

rutasExportar.get('/sitios', asinc(controlador.exportarSitios))

export default rutasInformes
