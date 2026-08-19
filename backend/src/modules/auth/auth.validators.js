/**
 * Esquemas de entrada del modulo de autenticacion.
 *
 * Los mensajes se muestran tal cual bajo el campo correspondiente, asi que se
 * escriben pensando en quien los va a leer, no en quien programo el esquema.
 */

import { z } from 'zod'

import config from '../../config/index.js'

const DOMINIO = config.dominioInstitucional

/**
 * Correo institucional. El diseno lo exige: solo cuentas @itagui.gov.co
 * entran al panel.
 */
export const correoInstitucional = z
  .string({ required_error: 'Escribe tu correo institucional' })
  .trim()
  .toLowerCase()
  .email('Ese correo no tiene un formato válido')
  .refine((valor) => valor.endsWith(`@${DOMINIO}`), {
    message: `Usa tu correo institucional @${DOMINIO}`,
  })

/**
 * Contrasena del panel. Se pide longitud y variedad, no una regla imposible de
 * recordar: son cuentas de trabajo que se usan a diario.
 */
export const contrasenaSegura = z
  .string({ required_error: 'Escribe una contraseña' })
  .min(10, 'La contraseña debe tener al menos 10 caracteres')
  .max(72, 'La contraseña no puede superar los 72 caracteres')
  .refine((v) => /[a-záéíóúñ]/.test(v) && /[A-ZÁÉÍÓÚÑ]/.test(v), {
    message: 'Combina mayúsculas y minúsculas',
  })
  .refine((v) => /\d/.test(v), { message: 'Incluye al menos un número' })

export const esquemaLogin = z.object({
  correo: correoInstitucional,
  contrasena: z.string({ required_error: 'Escribe tu contraseña' }).min(1, 'Escribe tu contraseña'),
  recordarme: z.boolean().optional().default(false),
})

export const esquemaRecuperar = z.object({
  correo: correoInstitucional,
})

export const esquemaRestablecer = z.object({
  token: z.string().min(20, 'El enlace no es válido'),
  contrasena: contrasenaSegura,
})

export const esquemaAceptarInvitacion = z.object({
  token: z.string().min(20, 'La invitación no es válida'),
  contrasena: contrasenaSegura,
})

export const esquemaCambiarContrasena = z.object({
  contrasenaActual: z.string().min(1, 'Escribe tu contraseña actual'),
  contrasenaNueva: contrasenaSegura,
})
