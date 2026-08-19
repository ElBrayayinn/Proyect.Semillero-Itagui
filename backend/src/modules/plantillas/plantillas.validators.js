/** Esquemas de las plantillas de respuesta. */

import { z } from 'zod'

import { textoBusqueda, booleanoOpcional } from '../sitios/sitios.validators.js'

export const TIPOS = ['PETICION', 'QUEJA', 'RECLAMO', 'SUGERENCIA', 'FELICITACION']

const campos = {
  nombre: z.string().trim().min(5, 'Ponle un nombre reconocible a la plantilla').max(160),
  cuerpo: z
    .string()
    .trim()
    .min(40, 'El cuerpo de la plantilla debe tener al menos 40 caracteres')
    .max(20_000),
  /// Sin tipo, la plantilla se ofrece para cualquier PQRS.
  tipoAplicable: z.enum(TIPOS).optional().nullable(),
  activa: z.boolean().optional(),
}

export const esquemaCrear = z.object(campos)

export const esquemaEditar = z.object(campos).partial()

export const esquemaListado = z.object({
  tipo: z.enum(TIPOS).optional(),
  activa: booleanoOpcional,
  q: textoBusqueda,
})

export const esquemaId = z.object({ id: z.coerce.number().int().positive() })
