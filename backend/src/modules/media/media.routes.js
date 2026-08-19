/** Rutas del banco de archivos: /api/admin/media */

import { Router } from 'express'

import asinc from '../../shared/utils/asincrono.js'
import validar from '../../shared/middleware/validar.js'
import { autenticar } from '../../shared/middleware/autenticacion.js'
import { exigeCapacidad } from '../../shared/middleware/permisos.js'
import { mixto } from '../../shared/middleware/subidas.js'
import * as controlador from './media.controller.js'
import * as esquemas from './media.validators.js'

export const rutasMediaAdmin = Router()

rutasMediaAdmin.use(autenticar, exigeCapacidad('media.escribir'))

// Las rutas literales van antes que `/:id`, o «almacenamiento» se leeria como
// un identificador y devolveria un 422 en vez del estado del disco.
rutasMediaAdmin.get('/almacenamiento', asinc(controlador.almacenamiento))

rutasMediaAdmin.get('/colecciones', asinc(controlador.colecciones))

rutasMediaAdmin.post(
  '/colecciones',
  validar({ cuerpo: esquemas.esquemaColeccion }),
  asinc(controlador.crearColeccion),
)

rutasMediaAdmin.patch(
  '/colecciones/:id',
  validar({ params: esquemas.esquemaId, cuerpo: esquemas.esquemaColeccionEditar }),
  asinc(controlador.actualizarColeccion),
)

rutasMediaAdmin.delete(
  '/colecciones/:id',
  exigeCapacidad('media.eliminar'),
  validar({ params: esquemas.esquemaId }),
  asinc(controlador.eliminarColeccion),
)

rutasMediaAdmin.get('/', validar({ consulta: esquemas.esquemaListado }), asinc(controlador.listar))

/** Subida multiple: imagenes y PDF en la misma peticion. */
rutasMediaAdmin.post(
  '/',
  mixto.array('archivos', 15),
  validar({ cuerpo: esquemas.esquemaSubida }),
  asinc(controlador.subir),
)

rutasMediaAdmin.get('/:id', validar({ params: esquemas.esquemaId }), asinc(controlador.detalle))

rutasMediaAdmin.get(
  '/:id/usos',
  validar({ params: esquemas.esquemaId }),
  asinc(controlador.usos),
)

rutasMediaAdmin.patch(
  '/:id',
  validar({ params: esquemas.esquemaId, cuerpo: esquemas.esquemaEditar }),
  asinc(controlador.actualizar),
)

rutasMediaAdmin.delete(
  '/:id',
  exigeCapacidad('media.eliminar'),
  validar({ params: esquemas.esquemaId }),
  asinc(controlador.eliminar),
)

export default rutasMediaAdmin
