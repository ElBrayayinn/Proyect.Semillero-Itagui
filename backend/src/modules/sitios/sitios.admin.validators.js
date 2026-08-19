/** Esquemas del editor de sitios. */

import { z } from 'zod'

import { paginacion, textoBusqueda, booleanoOpcional } from './sitios.validators.js'
import { fechaLocalNullable } from '../../shared/utils/esquemas.js'

export const ESTADOS = ['BORRADOR', 'EN_REVISION', 'PUBLICADO', 'ARCHIVADO']

/** Un dia de horario: o esta cerrado, o trae las dos horas. */
const franja = z
  .object({
    dia: z.coerce.number().int().min(0).max(6),
    abre: z.string().regex(/^\d{2}:\d{2}$/, 'La hora va como 08:00').nullish(),
    cierra: z.string().regex(/^\d{2}:\d{2}$/, 'La hora va como 18:00').nullish(),
    cerrado: z.boolean().optional().default(false),
  })
  .refine((h) => h.cerrado || (h.abre && h.cierra), {
    message: 'Indica la hora de apertura y de cierre, o marca el día como cerrado',
  })

const tarifa = z.object({
  concepto: z.string().trim().min(1).max(120),
  valor: z.coerce.number().min(0),
  nota: z.string().trim().max(200).optional(),
})

/** Campos de la ficha. Todos opcionales al editar; el alta exige los básicos. */
const campos = {
  nombre: z.string().trim().min(3, 'El nombre debe tener al menos 3 caracteres').max(200),
  slug: z
    .string()
    .trim()
    .regex(/^[a-z0-9-]+$/, 'La URL amigable solo admite minúsculas, números y guiones')
    .max(160)
    .optional(),
  entradilla: z
    .string()
    .trim()
    .min(20, 'La entradilla debe tener al menos 20 caracteres')
    .max(180, 'La entradilla no puede superar los 180 caracteres'),
  descripcionLarga: z.string().max(60_000).optional().nullable(),
  categoriaId: z.coerce.number().int().positive('Elige una categoría'),
  comuna: z.string().trim().max(120).optional().nullable(),
  direccion: z.string().trim().max(255).optional().nullable(),
  latitud: z.coerce.number().min(-90).max(90).optional().nullable(),
  longitud: z.coerce.number().min(-180).max(180).optional().nullable(),
  duracionSugerida: z.coerce.number().int().min(0).max(1440).optional().nullable(),
  telefono: z.string().trim().max(40).optional().nullable(),
  correo: z.string().trim().email('Ese correo no tiene un formato válido').max(160).optional().nullable(),
  sitioWeb: z.string().trim().max(255).optional().nullable(),
  redes: z
    .object({
      instagram: z.string().trim().max(120).optional(),
      facebook: z.string().trim().max(120).optional(),
      whatsapp: z.string().trim().max(40).optional(),
    })
    .optional()
    .nullable(),
  horarios: z.array(franja).max(7, 'La semana tiene siete días').optional().nullable(),
  tarifas: z.array(tarifa).max(20).optional().nullable(),
  entradaLibre: z.boolean().optional(),
  servicios: z.record(z.boolean()).optional().nullable(),
  atributos: z.record(z.any()).optional().nullable(),
  imagenPortadaId: z.coerce.number().int().positive().optional().nullable(),
  galeria: z.array(z.coerce.number().int().positive()).max(30).optional(),
  destacado: z.boolean().optional(),
  seoTitulo: z.string().trim().max(70, 'El título de SEO no debe pasar de 70 caracteres').optional().nullable(),
  seoDescripcion: z
    .string()
    .trim()
    .max(180, 'La descripción de SEO no debe pasar de 180 caracteres')
    .optional()
    .nullable(),
  resumenCambio: z.string().trim().max(255).optional(),
}

export const esquemaCrear = z.object(campos)

/** Al editar todo es opcional: el panel guarda solo lo que cambió. */
export const esquemaEditar = z.object(campos).partial()

export const esquemaListado = z.object({
  estado: z.enum(ESTADOS).optional(),
  categoriaId: z.coerce.number().int().positive().optional(),
  comuna: z.string().trim().max(120).optional(),
  destacado: booleanoOpcional,
  sinTraducir: booleanoOpcional,
  orden: z.enum(['nombre', 'actualizacion']).optional(),
  q: textoBusqueda,
  ...paginacion,
})

export const esquemaId = z.object({ id: z.coerce.number().int().positive() })

export const esquemaVersion = z.object({
  id: z.coerce.number().int().positive(),
  version: z.coerce.number().int().positive(),
})

export const esquemaEstado = z.object({
  estado: z.enum(ESTADOS, { errorMap: () => ({ message: 'Estado no válido' }) }),
  /// Publicación programada: la ficha se ve a partir de esta fecha.
  visibleDesde: fechaLocalNullable,
})

export const esquemaTraduccion = z.object({
  idioma: z.enum(['EN']).default('EN'),
  nombre: z.string().trim().min(3).max(200),
  entradilla: z.string().trim().min(20).max(180),
  descripcionLarga: z.string().max(60_000).optional().nullable(),
  estado: z.enum(ESTADOS).optional().default('PUBLICADO'),
})
