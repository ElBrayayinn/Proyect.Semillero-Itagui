/** Esquemas del editor de la agenda. */

import { z } from 'zod'

import { paginacion, textoBusqueda, booleanoOpcional } from '../sitios/sitios.validators.js'
import { fechaLocal, fechaLocalOpcional } from '../../shared/utils/esquemas.js'

export const ESTADOS = ['BORRADOR', 'PROGRAMADO', 'PUBLICADO', 'CANCELADO']
export const CATEGORIAS = ['MUSICA', 'DEPORTE', 'INFANTIL', 'FERIA', 'CULTURAL', 'CIUDADANO']

const hora = z.string().regex(/^\d{2}:\d{2}$/, 'La hora va como 18:00')

const punto = z.object({
  hora,
  descripcion: z.string().trim().min(1).max(200),
})

/** Cierre de vías declarado por quien monta el evento. */
const cierre = z.object({
  aplica: z.boolean(),
  tramo: z.string().trim().max(255).optional().nullable(),
})

const campos = {
  titulo: z.string().trim().min(3, 'El título debe tener al menos 3 caracteres').max(200),
  slug: z
    .string()
    .trim()
    .regex(/^[a-z0-9-]+$/, 'La URL amigable solo admite minúsculas, números y guiones')
    .max(160)
    .optional(),
  descripcion: z.string().max(60_000).optional().nullable(),
  imagenPortadaId: z.coerce.number().int().positive().optional().nullable(),

  fecha: fechaLocal,
  horaInicio: hora.optional().nullable(),
  duracionMinutos: z.coerce.number().int().min(0).max(10_080).optional().nullable(),
  todoElDia: z.boolean().optional(),

  sitioId: z.coerce.number().int().positive().optional().nullable(),
  lugarTexto: z.string().trim().max(200).optional().nullable(),
  direccionTexto: z.string().trim().max(255).optional().nullable(),

  categoriaEvento: z.enum(CATEGORIAS, { errorMap: () => ({ message: 'Elige la categoría del evento' }) }),
  entradaLibre: z.boolean().optional(),
  costo: z.coerce.number().min(0).optional().nullable(),
  aforo: z.coerce.number().int().min(0).max(1_000_000).optional().nullable(),
  requiereInscripcion: z.boolean().optional(),
  urlInscripcion: z.string().trim().url('El enlace de inscripción no es válido').max(255).optional().nullable(),

  publico: z.string().trim().max(160).optional().nullable(),
  organizador: z.string().trim().max(160).optional().nullable(),
  programacion: z.array(punto).max(30).optional().nullable(),

  destacadoEnPortada: z.boolean().optional(),
  enviarAlBoletin: z.boolean().optional(),
  cierreDeVias: cierre.optional().nullable(),

  seoTitulo: z.string().trim().max(70, 'El título de SEO no debe pasar de 70 caracteres').optional().nullable(),
  seoDescripcion: z
    .string()
    .trim()
    .max(180, 'La descripción de SEO no debe pasar de 180 caracteres')
    .optional()
    .nullable(),
}

/** Un evento necesita un lugar: o un sitio del inventario, o una dirección. */
const conLugar = (datos, ctx) => {
  if (datos.sitioId || datos.lugarTexto || datos.direccionTexto) return
  ctx.addIssue({
    code: z.ZodIssueCode.custom,
    path: ['lugarTexto'],
    message: 'Indica dónde es: elige un sitio del inventario o escribe el lugar',
  })
}

export const esquemaCrear = z.object(campos).superRefine(conLugar)

export const esquemaEditar = z.object(campos).partial()

export const esquemaListado = z.object({
  estado: z.enum(ESTADOS).optional(),
  categoria: z.enum(CATEGORIAS).optional(),
  sitioId: z.coerce.number().int().positive().optional(),
  destacado: booleanoOpcional,
  desde: fechaLocalOpcional,
  hasta: fechaLocalOpcional,
  orden: z.enum(['proximos', 'antiguos']).optional(),
  q: textoBusqueda,
  ...paginacion,
})

export const esquemaId = z.object({ id: z.coerce.number().int().positive() })

export const esquemaEstado = z.object({
  estado: z.enum(ESTADOS, { errorMap: () => ({ message: 'Estado no válido' }) }),
  /// Cancelar exige explicar por qué: el aviso se muestra en la ficha pública.
  motivo: z.string().trim().max(500).optional(),
})

export const esquemaProgramar = z.object({
  publicarEl: fechaLocal,
})
