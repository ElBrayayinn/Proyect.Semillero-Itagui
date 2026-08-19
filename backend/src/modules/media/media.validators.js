/** Esquemas del banco de imagenes y documentos. */

import { z } from 'zod'

import { paginacion, textoBusqueda, booleanoOpcional } from '../sitios/sitios.validators.js'

export const TIPOS = ['FOTOGRAFIA', 'DOCUMENTO', 'VIDEO']

export const esquemaListado = z.object({
  tipo: z.enum(TIPOS).optional(),
  coleccionId: z.coerce.number().int().positive().optional(),
  categoria: z.string().trim().max(80).optional(),
  kitPrensa: booleanoOpcional,
  sinAlt: booleanoOpcional,
  q: textoBusqueda,
  ...paginacion,
})

export const esquemaId = z.object({ id: z.coerce.number().int().positive() })

/**
 * Datos que acompanan a la subida. Llegan como campos de texto del multipart,
 * asi que todo se coacciona: `esKitPrensa` viaja como «true», no como booleano.
 */
export const esquemaSubida = z.object({
  carpeta: z
    .string()
    .trim()
    .regex(/^[a-z0-9-]+$/, 'La carpeta solo admite minúsculas, números y guiones')
    .max(40)
    .optional(),
  textoAlternativo: z.string().trim().max(255).optional(),
  categoriaGaleria: z.string().trim().max(80).optional(),
  credito: z.string().trim().max(160).optional(),
  coleccionId: z.coerce.number().int().positive().optional(),
  anio: z.coerce.number().int().min(1900).max(2100).optional(),
  esKitPrensa: booleanoOpcional,
})

export const esquemaEditar = z
  .object({
    textoAlternativo: z
      .string()
      .trim()
      .max(255, 'El texto alternativo no debe pasar de 255 caracteres')
      .nullish(),
    categoriaGaleria: z.string().trim().max(80).nullish(),
    credito: z.string().trim().max(160).nullish(),
    coleccionId: z.coerce.number().int().positive().nullish(),
    anio: z.coerce.number().int().min(1900).max(2100).nullish(),
    esKitPrensa: z.boolean().optional(),
  })
  .refine((datos) => Object.keys(datos).length > 0, { message: 'No enviaste ningún cambio' })

export const esquemaColeccion = z.object({
  nombre: z.string().trim().min(3, 'El nombre debe tener al menos 3 caracteres').max(120),
  descripcion: z.string().trim().max(500).optional().nullable(),
  portadaMediaId: z.coerce.number().int().positive().optional().nullable(),
})

export const esquemaColeccionEditar = esquemaColeccion.partial()
