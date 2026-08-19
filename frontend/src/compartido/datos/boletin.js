/**
 * Boletín semanal.
 *
 * Vive en `compartido` y no en `agenda` porque el formulario aparece en dos
 * sitios —la agenda y el pie de página— y ninguno de los dos es dueño del otro.
 */

import api from '@/compartido/datos/api.js'

export const suscribirseAlBoletin = ({ correo, sitioWeb }) =>
  api.crear('/boletin/suscribir', { correo, sitioWeb })
