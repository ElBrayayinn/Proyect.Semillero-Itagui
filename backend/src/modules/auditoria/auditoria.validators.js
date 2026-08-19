/** Esquemas de la consulta de auditoría. */

import { z } from 'zod'

import { paginacion } from '../sitios/sitios.validators.js'
import { fechaLocalOpcional } from '../../shared/utils/esquemas.js'

export const esquemaListado = z.object({
  usuarioId: z.coerce.number().int().positive().optional(),
  entidad: z.string().trim().max(60).optional(),
  entidadId: z.string().trim().max(60).optional(),
  accion: z.string().trim().max(60).optional(),
  desde: fechaLocalOpcional,
  hasta: fechaLocalOpcional,
  ...paginacion,
})
