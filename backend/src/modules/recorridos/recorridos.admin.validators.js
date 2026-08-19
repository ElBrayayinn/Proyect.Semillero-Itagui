/** Esquemas del editor de recorridos. */

import { z } from 'zod'

import { paginacion, textoBusqueda, booleanoOpcional } from '../sitios/sitios.validators.js'

export const ESTADOS = ['BORRADOR', 'EN_REVISION', 'PUBLICADO', 'ARCHIVADO']
export const TIPOS = [
  'CULTURAL',
  'GASTRONOMICO',
  'NATURAL',
  'CON_NINOS',
  'DEPORTIVO',
  'CORTO',
  'ACCESIBLE',
]
export const DIFICULTADES = ['BAJA', 'MEDIA', 'ALTA']

const parada = z.object({
  sitioId: z.coerce.number().int().positive(),
  tiempoEstanciaMinutos: z.coerce.number().int().min(0).max(600).optional(),
  notas: z.string().trim().max(1000).optional().nullable(),
})

const campos = {
  nombre: z.string().trim().min(3, 'El nombre debe tener al menos 3 caracteres').max(200),
  slug: z
    .string()
    .trim()
    .regex(/^[a-z0-9-]+$/, 'La URL amigable solo admite minúsculas, números y guiones')
    .max(160)
    .optional(),
  descripcion: z.string().max(60_000).optional().nullable(),
  imagenPortadaId: z.coerce.number().int().positive().optional().nullable(),

  tipo: z.enum(TIPOS, { errorMap: () => ({ message: 'Elige el tipo de recorrido' }) }),
  dificultad: z.enum(DIFICULTADES).optional().default('BAJA'),
  duracionDeclaradaMinutos: z.coerce.number().int().min(0).max(1440).optional().nullable(),

  ofreceGuia: z.boolean().optional(),
  guiaDias: z.string().trim().max(120).optional().nullable(),
  guiaHora: z.string().regex(/^\d{2}:\d{2}$/, 'La hora va como 09:00').optional().nullable(),
  guiaCupoMaximo: z.coerce.number().int().min(1).max(500).optional().nullable(),

  destacado: z.boolean().optional(),
  seoTitulo: z.string().trim().max(70, 'El título de SEO no debe pasar de 70 caracteres').optional().nullable(),
  seoDescripcion: z
    .string()
    .trim()
    .max(180, 'La descripción de SEO no debe pasar de 180 caracteres')
    .optional()
    .nullable(),

  paradas: z.array(parada).max(20, 'Un recorrido no debería pasar de 20 paradas').optional(),
}

export const esquemaCrear = z.object(campos)

export const esquemaEditar = z.object(campos).partial()

export const esquemaListado = z.object({
  estado: z.enum(ESTADOS).optional(),
  tipo: z.enum(TIPOS).optional(),
  dificultad: z.enum(DIFICULTADES).optional(),
  destacado: booleanoOpcional,
  q: textoBusqueda,
  ...paginacion,
})

export const esquemaId = z.object({ id: z.coerce.number().int().positive() })

export const esquemaEstado = z.object({
  estado: z.enum(ESTADOS, { errorMap: () => ({ message: 'Estado no válido' }) }),
})

/**
 * Reordenamiento por arrastre. El panel manda la lista completa en su nuevo
 * orden: mandar solo el movimiento obligaria a reconstruir el estado aqui y a
 * confiar en que el cliente y el servidor ven lo mismo.
 */
export const esquemaParadas = z.object({
  paradas: z.array(parada).min(1, 'Un recorrido necesita al menos una parada').max(20),
})
