/** Esquemas de la galeria y del envio ciudadano de fotografias. */

import { z } from 'zod'

import { paginacion } from '../sitios/sitios.validators.js'

export const esquemaListado = z.object({
  categoria: z.string().trim().max(80).optional(),
  tipo: z.enum(['FOTOGRAFIA', 'VIDEO', 'DOCUMENTO']).optional(),
  coleccionId: z.coerce.number().int().positive().optional(),
  ...paginacion,
})

/**
 * Aporte fotografico ciudadano.
 *
 * La aceptacion del tratamiento de datos es obligatoria por la Ley 1581 de
 * 2012: sin ella no se puede guardar ni el correo de quien envia.
 */
export const esquemaAporte = z.object({
  nombreAutor: z
    .string({ required_error: 'Escribe tu nombre' })
    .trim()
    .min(3, 'Escribe tu nombre completo')
    .max(160),

  correoAutor: z
    .string({ required_error: 'Escribe tu correo' })
    .trim()
    .email('Ese correo no tiene un formato válido')
    .max(160),

  mensaje: z
    .string()
    .trim()
    .max(1000, 'El mensaje no puede superar los 1000 caracteres')
    .optional()
    .transform((v) => (v ? v : null)),

  aceptaTratamientoDatos: z
    .union([z.boolean(), z.enum(['true', 'false', '1', '0'])])
    .transform((v) => v === true || v === 'true' || v === '1')
    .refine((v) => v === true, {
      message: 'Debes autorizar el tratamiento de tus datos para enviar las fotografías',
    }),
})
