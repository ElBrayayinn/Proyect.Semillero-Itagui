/**
 * Portada.
 *
 * Los anuncios, la presentación, los pasos y los aliados son contenido
 * editable; las cifras las cuenta el servidor y los testimonios son reseñas que
 * un moderador aprobó. Nada de eso puede vivir en el frontend, así que este
 * archivo solo sabe pedirlo.
 */

import api from '@/compartido/datos/api.js'

/** Ritmo del carrusel: 6 s por anuncio, con 700 ms de fundido. */
export const MS_POR_ANUNCIO = 6000

export const leerPortada = (senal) => api.obtener('/portada', undefined, senal)

/** Los siete destacados del mosaico de la portada. */
export const sitiosDestacados = (senal) =>
  api.obtener('/sitios', { destacado: true, limite: 7 }, senal).then((r) => r.datos)

export const recorridosDestacados = (senal) =>
  api.obtener('/recorridos', { destacado: true, limite: 3 }, senal).then((r) => r.datos)

export const proximosEventos = (senal) =>
  api.obtener('/eventos', { proximos: true, limite: 4 }, senal).then((r) => r.datos)
