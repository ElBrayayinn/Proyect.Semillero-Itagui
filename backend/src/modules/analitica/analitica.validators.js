/** Esquema del registro publico de analitica. */

import { z } from 'zod'

/**
 * Tipos que el frontend puede registrar.
 *
 * Deliberadamente menos que los del esquema: las vistas de ficha las registra
 * el servidor cuando sirve el detalle, y `BUSQUEDA` la registra el buscador.
 * Dejar que el cliente los mandara permitiria inflar las estadisticas del
 * portal desde una consola del navegador.
 */
export const TIPOS_PUBLICOS = ['LLEGADA_RUTA', 'RECORRIDO_CREADO', 'DESCARGA_MEDIA']

export const esquemaRegistrar = z.object({
  tipo: z.enum(TIPOS_PUBLICOS, {
    errorMap: () => ({ message: 'Ese tipo de evento no se puede registrar desde el portal' }),
  }),
  entidadId: z.coerce.number().int().positive().optional(),
  duracionSegundos: z.coerce.number().int().min(0).max(86_400).optional(),
  /// Identificador anonimo que genera el propio navegador.
  sesionId: z.string().trim().max(60).optional(),
})
