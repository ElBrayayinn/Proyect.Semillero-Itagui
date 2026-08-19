/** Esquemas del boletin. */

import { z } from 'zod'

export const esquemaSuscribir = z.object({
  correo: z
    .string({ required_error: 'Escribe tu correo' })
    .trim()
    .toLowerCase()
    .email('Ese correo no parece válido')
    .max(160, 'El correo es demasiado largo'),
  /**
   * Trampa para robots: es un campo oculto en el formulario. Una persona nunca
   * lo llena; un bot que rellena todo lo que encuentra, sí. Se acepta en el
   * esquema para poder rechazarlo en el servicio con un mensaje normal, en vez
   * de devolver un error de validacion que le diga al robot que lo intente sin
   * ese campo.
   */
  sitioWeb: z.string().trim().max(200).optional(),
})

export const esquemaToken = z.object({
  token: z.string().trim().min(20).max(80),
})
