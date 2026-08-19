/** Esquemas de la moderación de reseñas. */

import { z } from 'zod'

import { paginacion, textoBusqueda } from '../sitios/sitios.validators.js'

export const ESTADOS = ['PENDIENTE', 'APROBADA', 'RECHAZADA']

export const esquemaListado = z.object({
  estado: z.enum(ESTADOS).optional(),
  sitioId: z.coerce.number().int().positive().optional(),
  calificacion: z.coerce.number().int().min(1).max(5).optional(),
  q: textoBusqueda,
  ...paginacion,
})

export const esquemaId = z.object({ id: z.coerce.number().int().positive() })

export const esquemaModerar = z.object({
  estado: z.enum(['APROBADA', 'RECHAZADA'], {
    errorMap: () => ({ message: 'La reseña se aprueba o se rechaza' }),
  }),
  /// Queda en la auditoría: por qué se rechazó una opinión ciudadana importa.
  motivo: z.string().trim().max(500).optional(),
})

export const esquemaLote = z.object({
  ids: z.array(z.coerce.number().int().positive()).min(1, 'Elige al menos una reseña').max(100),
  estado: z.enum(['APROBADA', 'RECHAZADA']),
})
