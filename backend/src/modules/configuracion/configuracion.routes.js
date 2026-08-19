/**
 * Rutas publicas de configuracion.
 *
 * El CRUD del panel (`/api/admin/configuracion`) llega en el bloque del panel
 * administrativo; aqui solo vive lo que el portal necesita para arrancar.
 */

import { Router } from 'express'

import asinc from '../../shared/utils/asincrono.js'
import * as controlador from './configuracion.controller.js'

export const rutasConfiguracion = Router()

rutasConfiguracion.get('/publica', asinc(controlador.publica))

export default rutasConfiguracion
