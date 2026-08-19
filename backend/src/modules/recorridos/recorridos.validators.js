/** Esquemas de las consultas publicas de recorridos. */

import { z } from 'zod'

import { booleanoOpcional } from '../sitios/sitios.validators.js'

export const TIPOS_RECORRIDO = [
  'CULTURAL',
  'GASTRONOMICO',
  'NATURAL',
  'CON_NINOS',
  'DEPORTIVO',
  'CORTO',
  'ACCESIBLE',
]

export const DIFICULTADES = ['BAJA', 'MEDIA', 'ALTA']

export const esquemaListado = z.object({
  tipo: z.enum(TIPOS_RECORRIDO).optional(),
  dificultad: z.enum(DIFICULTADES).optional(),
  accesible: booleanoOpcional,
  destacado: booleanoOpcional,
})

export const esquemaSlug = z.object({
  slug: z.string().trim().min(1).max(160),
})
