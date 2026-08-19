/**
 * Esquemas de las solicitudes de registro.
 *
 * El formulario publico es largo y lo llena gente que no trabaja en la
 * Alcaldia, asi que cada mensaje dice que hacer, no que esta mal.
 */

import { z } from 'zod'

import { paginacion, textoBusqueda } from '../sitios/sitios.validators.js'
import { fechaLocal } from '../../shared/utils/esquemas.js'

export const ESTADOS = [
  'BORRADOR',
  'NUEVA',
  'EN_VERIFICACION',
  'APROBADA',
  'RECHAZADA',
  'CORRECCION_SOLICITADA',
]

/** Los campos de la lista de verificacion en campo. */
export const CAMPOS_VERIFICACION = [
  'direccionEnMunicipio',
  'camaraComercio',
  'autorizacionImagenes',
  'visitaRealizada',
  'horarioConfirmado',
]

/** Casilla de aceptacion que llega como texto en un formulario multipart. */
const casilla = (mensaje) =>
  z
    .union([z.boolean(), z.enum(['true', 'false', '1', '0'])])
    .transform((v) => v === true || v === 'true' || v === '1')
    .refine((v) => v === true, { message: mensaje })

const telefono = z
  .string({ required_error: 'Escribe un teléfono de contacto' })
  .trim()
  .min(7, 'El teléfono debe tener al menos 7 dígitos')
  .max(40)

export const esquemaRadicar = z.object({
  nombreSitio: z
    .string({ required_error: 'Escribe el nombre del sitio' })
    .trim()
    .min(3, 'El nombre debe tener al menos 3 caracteres')
    .max(200),

  categoriaId: z.coerce
    .number({ required_error: 'Elige una categoría' })
    .int()
    .positive('Elige una categoría'),

  entradilla: z
    .string({ required_error: 'Describe brevemente el sitio' })
    .trim()
    .min(40, 'Cuéntanos un poco más: al menos 40 caracteres')
    .max(600, 'La descripción no puede superar los 600 caracteres'),

  direccion: z
    .string({ required_error: 'Escribe la dirección' })
    .trim()
    .min(5, 'Escribe la dirección completa')
    .max(255),

  comuna: z.string().trim().max(120).optional(),
  telefono,
  correo: z
    .string({ required_error: 'Escribe un correo de contacto' })
    .trim()
    .toLowerCase()
    .email('Ese correo no tiene un formato válido')
    .max(160),

  horarioTexto: z.string().trim().max(255).optional(),
  sitioWebORed: z.string().trim().max(255).optional(),

  solicitanteNombre: z
    .string({ required_error: 'Escribe tu nombre' })
    .trim()
    .min(3, 'Escribe tu nombre completo')
    .max(160),
  solicitanteRol: z.string().trim().max(120).optional(),
  solicitanteDocumento: z.string().trim().max(40).optional(),

  /// Obligatorio para alojamiento; lo comprueba el service, que conoce la categoria.
  rnt: z.string().trim().max(40).optional(),

  aceptaTratamientoDatos: casilla(
    'Debes autorizar el tratamiento de tus datos para radicar la solicitud',
  ),
})

/**
 * Consulta del estado de una solicitud.
 *
 * Igual que en PQRS: el radicado es correlativo, así que se pide también el
 * correo del solicitante. Sin él, recorrer TUR-2026-0001, 0002… dejaba a la
 * vista el nombre del sitio y el motivo de rechazo de todos los trámites.
 */
export const esquemaConsulta = z.object({
  radicado: z
    .string({ required_error: 'Escribe tu número de radicado' })
    .trim()
    .toUpperCase()
    .regex(/^TUR-\d{4}-\d{4,}$/, 'El radicado tiene la forma TUR-2026-0001'),
  correo: z
    .string({ required_error: 'Escribe el correo con el que radicaste' })
    .trim()
    .toLowerCase()
    .email('Ese correo no tiene un formato válido')
    .max(160),
})

export const esquemaBandeja = z.object({
  estado: z.enum(ESTADOS).optional(),
  categoriaId: z.coerce.number().int().positive().optional(),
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
  usuarioId: z.coerce.number().int().positive({ message: 'Elige a quién asignar la solicitud' }),
})

export const esquemaAsignarLote = z.object({
  ids: z.array(z.coerce.number().int().positive()).min(1, 'Elige al menos una solicitud'),
  usuarioId: z.coerce.number().int().positive({ message: 'Elige a quién asignar las solicitudes' }),
})

export const esquemaVerificacion = z.object({
  listaVerificacion: z
    .object(Object.fromEntries(CAMPOS_VERIFICACION.map((campo) => [campo, z.boolean().optional()])))
    .partial(),
  notaVerificacion: z.string().trim().max(2000).optional(),
})

export const esquemaVisita = z.object({
  fecha: fechaLocal,
  nota: z.string().trim().max(500).optional(),
})

export const esquemaRechazo = z.object({
  motivo: z
    .string({ required_error: 'Escribe el motivo del rechazo' })
    .trim()
    .min(15, 'Explica el motivo: el solicitante recibirá este texto')
    .max(2000),
})

export const esquemaCorreccion = z.object({
  observacion: z
    .string({ required_error: 'Escribe qué debe corregir' })
    .trim()
    .min(15, 'Explica qué falta: el solicitante recibirá este texto')
    .max(2000),
})
