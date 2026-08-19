/** Esquemas de las resenas de visitantes. */

import { z } from 'zod'

export const esquemaListado = z.object({
  pagina: z.coerce.number().int().positive().optional(),
  limite: z.coerce.number().int().positive().max(50).optional(),
})

export const esquemaCrear = z.object({
  calificacion: z.coerce
    .number({ required_error: 'Elige una calificación' })
    .int('Elige una calificación entre 1 y 5')
    .min(1, 'La calificación mínima es 1')
    .max(5, 'La calificación máxima es 5'),

  comentario: z
    .string()
    .trim()
    .max(1000, 'El comentario no puede superar los 1000 caracteres')
    .optional()
    .transform((v) => (v ? v : null)),

  nombreVisitante: z
    .string({ required_error: 'Escribe tu nombre' })
    .trim()
    .min(3, 'Escribe tu nombre completo')
    .max(120, 'El nombre es demasiado largo'),

  /// Opcional: sirve para avisar cuando la resena se publica.
  correoVisitante: z
    .string()
    .trim()
    .email('Ese correo no tiene un formato válido')
    .max(160)
    .optional()
    .or(z.literal('').transform(() => undefined)),
})
