/** Esquemas del proxy de rutas. */

import { z } from 'zod'

export const MODOS = ['PIE', 'BICICLETA', 'VEHICULO']

/**
 * Coordenada del visitante.
 *
 * Se acota al recuadro de Antioquia: una latitud de Noruega en un portal de
 * Itagüí es un error del cliente, y calcular esa ruta gastaría un crédito para
 * devolver algo que nadie va a usar.
 */
const FUERA = 'Esa ubicación queda fuera de la región'

export const coordenada = z.object({
  lat: z.coerce.number().min(5.0, FUERA).max(8.9, FUERA),
  lng: z.coerce.number().min(-77.5, FUERA).max(-73.8, FUERA),
})

const modo = z.enum(MODOS, { errorMap: () => ({ message: 'El modo va como PIE, BICICLETA o VEHICULO' }) })

export const esquemaCalcular = z.object({
  origen: coordenada,
  destinoSitioId: z.coerce.number().int().positive('Indica el sitio de destino'),
  modo: modo.optional().default('PIE'),
})

export const esquemaRecorrido = z.object({
  /// Sin origen, la ruta empieza en la primera parada del recorrido.
  origen: coordenada.optional().nullable(),
  modo: modo.optional().default('PIE'),
})

export const esquemaOptimizar = z.object({
  origen: coordenada,
  sitioIds: z
    .array(z.coerce.number().int().positive())
    .min(2, 'Elige al menos dos sitios')
    .max(12, 'El planificador trabaja con hasta doce paradas'),
  modo: modo.optional().default('PIE'),
})

export const esquemaMatriz = z.object({
  /// Llega por query como `sitioIds=3,7,11`.
  sitioIds: z
    .string()
    .transform((valor) => valor.split(',').map((n) => Number(n.trim())))
    .pipe(
      z
        .array(z.number().int().positive())
        .min(2, 'Elige al menos dos sitios')
        .max(12, 'La matriz trabaja con hasta doce paradas'),
    ),
  modo: modo.optional().default('PIE'),
})

export const esquemaLlegada = z.object({
  sitioId: z.coerce.number().int().positive(),
  duracionSegundos: z.coerce.number().int().min(0).max(86_400).optional(),
})

export const esquemaId = z.object({ id: z.coerce.number().int().positive() })
