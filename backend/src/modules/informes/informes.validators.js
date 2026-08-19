/** Esquemas de los informes. */

import { z } from 'zod'

import { fechaLocalOpcional } from '../../shared/utils/esquemas.js'
import { CLAVES } from './informes.definiciones.js'

export const FORMATOS = ['xlsx', 'pdf', 'csv']

export const esquemaGenerar = z.object({
  informe: z.enum(CLAVES, {
    errorMap: () => ({ message: `El informe va como ${CLAVES.join(', ')}` }),
  }),
  formato: z
    .enum(FORMATOS, { errorMap: () => ({ message: 'El formato va como xlsx, pdf o csv' }) })
    .optional()
    .default('xlsx'),
  desde: fechaLocalOpcional,
  hasta: fechaLocalOpcional,
})

/** Los mismos filtros, pero por query, para las descargas directas. */
export const esquemaExportar = z.object({
  desde: fechaLocalOpcional,
  hasta: fechaLocalOpcional,
})
