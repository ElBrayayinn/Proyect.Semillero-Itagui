/** Ruta publica de analitica, montada en /api/analitica. */

import { Router } from 'express'

import validar from '../../shared/middleware/validar.js'
import * as controlador from './analitica.controller.js'
import * as esquemas from './analitica.validators.js'

export const rutasAnalitica = Router()

rutasAnalitica.post('/', validar({ cuerpo: esquemas.esquemaRegistrar }), controlador.registrar)

export default rutasAnalitica
