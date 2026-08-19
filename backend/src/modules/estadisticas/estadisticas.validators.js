/** Esquemas de las estadísticas. */

import { z } from 'zod'

export const PERIODOS = ['7d', '30d', '60d', '12m']

export const esquemaPanel = z.object({
  periodo: z
    .enum(PERIODOS, { errorMap: () => ({ message: 'El periodo va como 7d, 30d, 60d o 12m' }) })
    .optional()
    .default('30d'),
})

export const esquemaSinResultado = esquemaPanel.extend({
  limite: z.coerce.number().int().min(1).max(100).optional().default(30),
})
