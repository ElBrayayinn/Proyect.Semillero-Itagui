/**
 * Recuperación de acceso al panel.
 *
 * Son las cuatro operaciones que rodean a la contraseña y que no pasan por el
 * contexto de sesión: ninguna deja al usuario dentro salvo la de aceptar la
 * invitación y la de restablecer, que devuelven credenciales igual que el
 * login. El contexto las adopta después.
 */

import api from '@/compartido/datos/api.js'

/**
 * Pide el enlace de recuperación.
 *
 * La respuesta es siempre la misma exista o no la cuenta: si dijera «ese
 * correo no está registrado», el formulario serviría para averiguar quién
 * trabaja en la Secretaría.
 */
export const pedirRecuperacion = (correo) => api.crear('/auth/recuperar', { correo })

export const restablecerContrasena = (token, contrasena) =>
  api.crear('/auth/restablecer', { token, contrasena })

export const aceptarInvitacion = (token, contrasena) =>
  api.crear('/auth/aceptar-invitacion', { token, contrasena })

export const cambiarContrasena = (contrasenaActual, contrasenaNueva) =>
  api.crear('/auth/cambiar-contrasena', { contrasenaActual, contrasenaNueva })

/**
 * Reglas de la contraseña, en el mismo orden en que las valida el servidor.
 *
 * Se repiten aquí a propósito, y es la única duplicación que se permite en el
 * proyecto: una contraseña rechazada después de escribirla es la peor forma de
 * enterarse de los requisitos, así que la lista se pinta mientras se teclea.
 * El servidor sigue siendo quien decide.
 */
export const REGLAS_CONTRASENA = [
  { texto: 'Al menos 10 caracteres', cumple: (v) => v.length >= 10 },
  {
    texto: 'Mayúsculas y minúsculas',
    cumple: (v) => /[a-záéíóúñ]/.test(v) && /[A-ZÁÉÍÓÚÑ]/.test(v),
  },
  { texto: 'Al menos un número', cumple: (v) => /\d/.test(v) },
]

export const contrasenaValida = (v) => REGLAS_CONTRASENA.every((r) => r.cumple(v ?? ''))
