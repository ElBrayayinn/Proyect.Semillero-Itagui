/** Esquemas de la administracion de categorias. */

import { z } from 'zod'

export const TIPOS = ['SITIO', 'EVENTO']

const campos = {
  nombre: z.string().trim().min(3, 'El nombre debe tener al menos 3 caracteres').max(120),
  slug: z
    .string()
    .trim()
    .regex(/^[a-z0-9-]+$/, 'La URL amigable solo admite minúsculas, números y guiones')
    .max(80)
    .optional(),
  descripcion: z.string().trim().max(2000).optional().nullable(),
  icono: z.string().trim().max(60).optional().nullable(),
  color: z
    .string()
    .trim()
    .regex(/^#[0-9a-fA-F]{6}$/, 'El color va en hexadecimal, como #1B6E3C')
    .optional()
    .nullable(),
  orden: z.coerce.number().int().min(0).max(999).optional(),
  activa: z.boolean().optional(),
  tipo: z.enum(TIPOS).optional().default('SITIO'),
}

export const esquemaCrear = z.object(campos)

export const esquemaEditar = z.object(campos).partial()

export const esquemaListado = z.object({ tipo: z.enum(TIPOS).optional() })

export const esquemaId = z.object({ id: z.coerce.number().int().positive() })

export const esquemaOrden = z.object({
  orden: z
    .array(z.coerce.number().int().positive())
    .min(1, 'Envía el orden de las categorías')
    .max(60),
})
