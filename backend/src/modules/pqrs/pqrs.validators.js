/** Esquemas de PQRS. */

import { z } from 'zod'

import { paginacion, textoBusqueda } from '../sitios/sitios.validators.js'

export const TIPOS = ['PETICION', 'QUEJA', 'RECLAMO', 'SUGERENCIA', 'FELICITACION']
export const SUBTIPOS = ['INTERES_GENERAL', 'SOLICITUD_INFORMACION', 'CONSULTA_ESPECIALIZADA']
export const ESTADOS = ['RECIBIDA', 'ASIGNADA', 'RESPONDIDA', 'TRASLADADA', 'CERRADA']

const casilla = (mensaje) =>
  z
    .union([z.boolean(), z.enum(['true', 'false', '1', '0'])])
    .transform((v) => v === true || v === 'true' || v === '1')
    .refine((v) => v === true, { message: mensaje })

export const esquemaRadicar = z.object({
  tipo: z.enum(TIPOS, { errorMap: () => ({ message: 'Elige el tipo de solicitud' }) }),

  /// Solo las peticiones se subdividen; el service comprueba la coherencia.
  subtipo: z.enum(SUBTIPOS).optional(),

  nombreCompleto: z
    .string({ required_error: 'Escribe tu nombre' })
    .trim()
    .min(3, 'Escribe tu nombre completo')
    .max(160),

  documento: z.string().trim().max(40).optional(),

  correo: z
    .string({ required_error: 'Escribe tu correo' })
    .trim()
    .toLowerCase()
    .email('Ese correo no tiene un formato válido')
    .max(160),

  telefono: z.string().trim().max(40).optional(),

  asunto: z
    .string({ required_error: 'Escribe el asunto' })
    .trim()
    .min(5, 'El asunto debe tener al menos 5 caracteres')
    .max(200),

  descripcion: z
    .string({ required_error: 'Cuéntanos qué necesitas' })
    .trim()
    .min(30, 'Explica tu solicitud con al menos 30 caracteres')
    .max(5000, 'La descripción no puede superar los 5000 caracteres'),

  sitioRelacionadoId: z.coerce.number().int().positive().optional(),

  aceptaTratamientoDatos: casilla(
    'Debes autorizar el tratamiento de tus datos para radicar la solicitud',
  ),
})

/**
 * Consulta del estado de una PQRS.
 *
 * Pide el radicado **y** el correo con el que se radicó. El radicado es
 * correlativo —PQRS-2026-0001, 0002…—, así que por sí solo no identifica a
 * nadie: con él bastaba para recorrer los asuntos y las respuestas de todas
 * las peticiones del municipio, que son datos personales de quien las escribió.
 */
export const esquemaConsulta = z.object({
  radicado: z
    .string({ required_error: 'Escribe tu número de radicado' })
    .trim()
    .toUpperCase()
    .regex(/^PQRS-\d{4}-\d{4,}$/, 'El radicado tiene la forma PQRS-2026-0001'),
  correo: z
    .string({ required_error: 'Escribe el correo con el que radicaste' })
    .trim()
    .toLowerCase()
    .email('Ese correo no tiene un formato válido')
    .max(160),
})

export const esquemaBandeja = z.object({
  estado: z.enum(ESTADOS).optional(),
  tipo: z.enum(TIPOS).optional(),
  asignadoA: z.coerce.number().int().positive().optional(),
  sinAsignar: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => (v === undefined ? undefined : v === 'true')),
  porVencer: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => (v === undefined ? undefined : v === 'true')),
  q: textoBusqueda,
  ...paginacion,
})

export const esquemaId = z.object({ id: z.coerce.number().int().positive() })

export const esquemaAsignar = z.object({
  usuarioId: z.coerce.number().int().positive({ message: 'Elige a quién asignar la PQRS' }),
})

export const esquemaResponder = z.object({
  respuesta: z
    .string({ required_error: 'Escribe la respuesta' })
    .trim()
    .min(30, 'La respuesta debe tener al menos 30 caracteres')
    .max(10_000),
  /// Cerrar el radicado al responder es lo normal, pero se puede dejar abierto.
  cerrar: z.boolean().optional().default(true),
})

export const esquemaTrasladar = z.object({
  dependencia: z
    .string({ required_error: 'Escribe la dependencia' })
    .trim()
    .min(3, 'Escribe el nombre de la dependencia')
    .max(160),
  nota: z.string().trim().max(2000).optional(),
})

export const esquemaInforme = z.object({
  mes: z.coerce.number().int().min(1).max(12).optional(),
  anio: z.coerce.number().int().min(2020).max(2100).optional(),
})

export const esquemaPlantillas = z.object({
  tipo: z.enum(TIPOS).optional(),
})
