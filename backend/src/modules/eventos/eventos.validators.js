/** Esquemas de las consultas publicas de la agenda. */

import { z } from 'zod'

import { booleanoOpcional, paginacion, textoBusqueda } from '../sitios/sitios.validators.js'

export const CATEGORIAS_EVENTO = [
  'MUSICA',
  'DEPORTE',
  'INFANTIL',
  'FERIA',
  'CULTURAL',
  'CIUDADANO',
]

export const esquemaListado = z.object({
  mes: z.coerce.number().int().min(1, 'El mes va de 1 a 12').max(12, 'El mes va de 1 a 12').optional(),
  anio: z.coerce.number().int().min(2020).max(2100).optional(),
  categoria: z.enum(CATEGORIAS_EVENTO).optional(),
  sitioId: z.coerce.number().int().positive().optional(),
  destacado: booleanoOpcional,
  /// Ignora el mes y devuelve lo que viene desde hoy.
  proximos: booleanoOpcional,
  q: textoBusqueda,
  ...paginacion,
})

export const esquemaSlug = z.object({
  slug: z.string().trim().min(1).max(160),
})
