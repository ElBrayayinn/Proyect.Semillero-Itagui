/** Esquemas de la moderación de aportes fotográficos. */

import { z } from 'zod'

import { paginacion, textoBusqueda } from '../sitios/sitios.validators.js'

export const ESTADOS = ['PENDIENTE', 'APROBADO', 'RECHAZADO']

export const esquemaListado = z.object({
  estado: z.enum(ESTADOS).optional(),
  q: textoBusqueda,
  ...paginacion,
})

export const esquemaId = z.object({ id: z.coerce.number().int().positive() })

export const esquemaAprobar = z.object({
  /// Sin categoría la foto no aparece en ninguna parte de la galería.
  categoriaGaleria: z.string().trim().min(2, 'Elige la categoría de la galería').max(80),
  /// Se puede publicar solo parte del aporte; por omisión, todo.
  mediaIds: z.array(z.coerce.number().int().positive()).max(20).optional(),
  coleccionId: z.coerce.number().int().positive().optional(),
  anio: z.coerce.number().int().min(1900).max(2100).optional(),
  credito: z.string().trim().max(160).optional(),
})

export const esquemaRechazar = z.object({
  motivo: z.string().trim().max(500).optional(),
})
