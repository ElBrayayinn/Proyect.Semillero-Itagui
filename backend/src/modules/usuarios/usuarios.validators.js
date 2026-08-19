/** Esquemas de las cuentas del panel. */

import { z } from 'zod'

import config from '../../config/index.js'
import { paginacion, textoBusqueda, booleanoOpcional } from '../sitios/sitios.validators.js'

export const ROLES = ['ADMIN', 'EDITOR', 'VERIFICADOR', 'CONSULTA']

/**
 * El panel es institucional: solo se invita a correos del dominio del
 * municipio. Es la misma regla que aplica el login.
 */
const correoInstitucional = z
  .string()
  .trim()
  .toLowerCase()
  .email('Ese correo no tiene un formato válido')
  .max(160)
  .refine((correo) => correo.endsWith(`@${config.dominioInstitucional}`), {
    message: `El panel solo admite correos @${config.dominioInstitucional}`,
  })

export const esquemaCrear = z.object({
  nombreCompleto: z.string().trim().min(5, 'Escribe el nombre completo').max(160),
  correo: correoInstitucional,
  rol: z.enum(ROLES, { errorMap: () => ({ message: 'Elige el rol de la cuenta' }) }),
  dependencia: z.string().trim().max(120).optional().nullable(),
})

export const esquemaEditar = z
  .object({
    nombreCompleto: z.string().trim().min(5).max(160).optional(),
    rol: z.enum(ROLES).optional(),
    dependencia: z.string().trim().max(120).nullish(),
  })
  .refine((datos) => Object.keys(datos).length > 0, { message: 'No enviaste ningún cambio' })

export const esquemaListado = z.object({
  rol: z.enum(ROLES).optional(),
  activo: booleanoOpcional,
  q: textoBusqueda,
  ...paginacion,
})

export const esquemaId = z.object({ id: z.coerce.number().int().positive() })

export const esquemaActivo = z.object({
  activo: z.boolean({ errorMap: () => ({ message: 'Indica si la cuenta queda activa' }) }),
})
