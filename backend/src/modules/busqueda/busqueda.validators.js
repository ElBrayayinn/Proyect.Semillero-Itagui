/** Esquemas del buscador. */

import { z } from 'zod'

import { paginacion } from '../sitios/sitios.validators.js'

export const TIPOS = ['todo', 'sitio', 'evento', 'recorrido']

export const esquemaBuscar = z.object({
  /// Se acepta vacio: la vista de resultados existe antes de escribir nada.
  q: z.string().trim().max(120).optional().default(''),
  tipo: z.enum(TIPOS).optional(),
  ...paginacion,
})

export const esquemaSugerencias = z.object({
  q: z.string().trim().max(120).optional().default(''),
  limite: z.coerce.number().int().positive().max(15).optional(),
})

export const esquemaPopulares = z.object({
  dias: z.coerce.number().int().min(1).max(365).optional().default(30),
  limite: z.coerce.number().int().positive().max(20).optional().default(8),
})
