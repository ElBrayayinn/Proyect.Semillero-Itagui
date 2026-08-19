/** Esquemas del planificador de visita. */

import { z } from 'zod'

import { coordenada } from '../rutas/rutas.validators.js'
import { fechaLocalOpcional } from '../../shared/utils/esquemas.js'

export const COMPANIA = ['SOLO', 'PAREJA', 'FAMILIA', 'GRUPO']
export const MODOS = ['PIE', 'BICICLETA', 'VEHICULO']

/**
 * Duraciones que ofrece el formulario, en minutos.
 *
 * El frontend muestra «medio día» y manda 240: la etiqueta es cosa suya, el
 * número es lo que el algoritmo entiende.
 */
export const DURACIONES = { UN_PAR_DE_HORAS: 120, MEDIO_DIA: 240, DIA_COMPLETO: 480, FIN_DE_SEMANA: 960 }

const hora = z.string().regex(/^\d{2}:\d{2}$/, 'La hora va como 09:00')

export const esquemaGenerar = z.object({
  fecha: fechaLocalOpcional,
  duracionMinutos: z.coerce
    .number()
    .int()
    .min(60, 'Un plan necesita al menos una hora')
    .max(960, 'Para más de dos jornadas, arma un plan por día'),
  horaInicio: hora.optional(),
  compania: z.enum(COMPANIA).optional(),
  intereses: z
    .array(z.string().trim().max(40))
    .max(8, 'Elige hasta ocho intereses')
    .optional()
    .default([]),
  comuna: z.string().trim().max(120).optional(),
  preferencias: z
    .object({
      soloAccesibles: z.boolean().optional(),
      evitarCaminatasLargas: z.boolean().optional(),
      incluirComida: z.boolean().optional(),
    })
    .optional()
    .default({}),
  /// Sin ubicación el plan arranca en la parada mejor valorada.
  origen: coordenada.optional().nullable(),
  modo: z.enum(MODOS).optional().default('PIE'),
})

const parada = z.object({
  sitioId: z.coerce.number().int().positive(),
  minutosEstancia: z.coerce.number().int().min(5).max(480).optional(),
})

export const esquemaActualizar = z
  .object({
    /// La lista completa, en su nuevo orden: quitar y reordenar es lo mismo.
    paradas: z.array(parada).min(1, 'Deja al menos una parada').max(15).optional(),
    fecha: fechaLocalOpcional,
    horaInicio: hora.optional(),
    modo: z.enum(MODOS).optional(),
  })
  .refine((datos) => Object.keys(datos).length > 0, { message: 'No enviaste ningún cambio' })

export const esquemaCodigo = z.object({
  codigo: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9]{6,12}$/, 'Ese código no tiene el formato de un plan'),
})
