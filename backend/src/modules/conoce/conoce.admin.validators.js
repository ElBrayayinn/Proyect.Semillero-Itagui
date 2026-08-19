/** Esquemas del editor de contenido editorial. */

import { z } from 'zod'

/**
 * Paginas editables desde el panel.
 *
 * Es una lista cerrada a proposito: sin ella, un `PUT` con una pagina inventada
 * crearia bloques que ninguna vista lee nunca, y la tabla se llenaria de basura
 * silenciosa que nadie sabria de donde salio.
 */
export const PAGINAS = ['portada', 'conoce', 'pie']

const nombreDeBloque = z
  .string()
  .trim()
  .min(1)
  .max(60)
  .regex(/^[a-z0-9-]+$/, 'El bloque va en minúsculas, con guiones')

export const esquemaPagina = z.object({
  pagina: z.enum(PAGINAS, { errorMap: () => ({ message: 'Esa página no es editable' }) }),
})

export const esquemaBloque = esquemaPagina.extend({ bloque: nombreDeBloque })

export const esquemaGuardar = z.object({
  /**
   * La forma la decide cada bloque: unos son un objeto con claves —la
   * presentacion, la portada— y otros una lista —los anuncios, los aliados—.
   * Se aceptan ambas, pero no un valor suelto: guardar un numero o una cadena
   * dejaria a la vista sin nada que recorrer ni que leer.
   */
  datos: z.union([z.record(z.any()), z.array(z.any())], {
    required_error: 'Falta el contenido del bloque',
    invalid_type_error: 'El contenido del bloque debe ser un objeto o una lista',
  }),
  orden: z.coerce.number().int().min(0).max(999).optional(),
})

export const esquemaReordenar = z.object({
  bloques: z
    .array(z.object({ bloque: nombreDeBloque, orden: z.coerce.number().int().min(0).max(999) }))
    .min(1, 'Manda al menos un bloque'),
})

export const esquemaIdioma = z.object({
  idioma: z.enum(['ES', 'EN']).optional().default('ES'),
})
