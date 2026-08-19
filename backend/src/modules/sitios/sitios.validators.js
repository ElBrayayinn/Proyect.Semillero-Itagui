/**
 * Esquemas de las consultas publicas del inventario.
 *
 * La consulta llega siempre como texto: aqui se convierte a numeros y
 * booleanos una sola vez, para que el service reciba datos y no cadenas.
 */

import { z } from 'zod'

/** "true"/"1" → true. Ausente → undefined, que significa «sin filtrar». */
export const booleanoOpcional = z
  .enum(['true', 'false', '1', '0'])
  .optional()
  .transform((v) => (v === undefined ? undefined : v === 'true' || v === '1'))

export const paginacion = {
  pagina: z.coerce.number().int().positive().optional(),
  limite: z.coerce.number().int().positive().max(100).optional(),
}

/** Texto de busqueda: se recorta y se descarta si queda vacio. */
export const textoBusqueda = z
  .string()
  .trim()
  .max(120)
  .optional()
  .transform((v) => (v ? v : undefined))

export const esquemaListado = z.object({
  categoria: z.string().trim().max(80).optional(),
  comuna: z.string().trim().max(120).optional(),
  q: textoBusqueda,
  destacado: booleanoOpcional,
  accesible: booleanoOpcional,
  ...paginacion,
})

export const esquemaSlug = z.object({
  slug: z.string().trim().min(1).max(160),
})

export const esquemaCercanos = z.object({
  /// Radio en metros. Mas de 5 km deja de ser «cercano» en un municipio de 21 km².
  radio: z.coerce.number().int().min(100).max(5000).optional().default(1000),
})

export const esquemaAlojamiento = z.object({
  comuna: z.string().trim().max(120).optional(),
  precioMax: z.coerce.number().int().positive().optional(),
  servicios: z
    .string()
    .optional()
    .transform((v) => (v ? v.split(',').map((s) => s.trim()).filter(Boolean) : undefined)),
  q: textoBusqueda,
  ...paginacion,
})

export const esquemaGastronomia = z.object({
  comuna: z.string().trim().max(120).optional(),
  tipoCocina: z.string().trim().max(80).optional(),
  rangoPrecio: z.enum(['$', '$$', '$$$']).optional(),
  q: textoBusqueda,
  ...paginacion,
})
