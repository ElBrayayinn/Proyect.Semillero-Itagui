/** Rutas del editor de contenido editorial: /api/admin/contenido */

import { Router } from 'express'

import asinc from '../../shared/utils/asincrono.js'
import validar from '../../shared/middleware/validar.js'
import { autenticar } from '../../shared/middleware/autenticacion.js'
import { exigeCapacidad } from '../../shared/middleware/permisos.js'
import * as controlador from './conoce.admin.controller.js'
import * as esquemas from './conoce.admin.validators.js'

export const rutasContenidoAdmin = Router()

rutasContenidoAdmin.use(autenticar, exigeCapacidad('panel.ver'))

rutasContenidoAdmin.get(
  '/:pagina',
  validar({ params: esquemas.esquemaPagina, consulta: esquemas.esquemaIdioma }),
  asinc(controlador.bloques),
)

/// El reorden va antes que `/:pagina/:bloque` para que «orden» no se lea como
/// el nombre de un bloque.
rutasContenidoAdmin.patch(
  '/:pagina/orden',
  exigeCapacidad('contenido.escribir'),
  validar({
    params: esquemas.esquemaPagina,
    consulta: esquemas.esquemaIdioma,
    cuerpo: esquemas.esquemaReordenar,
  }),
  asinc(controlador.reordenar),
)

rutasContenidoAdmin.put(
  '/:pagina/:bloque',
  exigeCapacidad('contenido.escribir'),
  validar({
    params: esquemas.esquemaBloque,
    consulta: esquemas.esquemaIdioma,
    cuerpo: esquemas.esquemaGuardar,
  }),
  asinc(controlador.guardar),
)

rutasContenidoAdmin.delete(
  '/:pagina/:bloque',
  exigeCapacidad('contenido.escribir'),
  validar({ params: esquemas.esquemaBloque, consulta: esquemas.esquemaIdioma }),
  asinc(controlador.eliminar),
)

export default rutasContenidoAdmin
