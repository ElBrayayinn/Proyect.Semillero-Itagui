/**
 * Contenido editorial de «Conoce Itagui» y del pie de pagina.
 *
 * El diseno es tajante: no puede quedar ningun texto, imagen, cifra ni enlace
 * quemado en el frontend. La fundacion en 1743, los 21,09 km², los hitos
 * historicos, las comunas, los enlaces del pie y los textos legales salen
 * todos de aqui y se editan desde el panel.
 */

import { ErrorNoEncontrado } from '../../shared/errors/index.js'
import { meta, migas } from '../../shared/lib/seo.js'
import * as repositorio from './conoce.repository.js'

/** Convierte la lista de bloques en un objeto indexado por nombre de bloque. */
function porBloque(filas) {
  return Object.fromEntries(filas.map((f) => [f.bloque, f.datos]))
}

/**
 * Carpeta publica de las fotografias del diseno.
 *
 * El editor del panel guarda en el JSON del bloque el nombre del archivo, no
 * su ruta: quien escribe la historia del municipio no tiene por que saber donde
 * viven los PNG. Resolverlo aqui evita que el frontend tenga que adivinarlo, y
 * evita sobre todo que lo adivine distinto en cada vista.
 */
const CARPETA_FOTOS = '/assets'

const urlDeFoto = (nombre) => {
  if (!nombre) return null
  /// Ya resuelta: una URL absoluta o una ruta del almacen de subidas.
  if (/^(https?:)?\/\//.test(nombre) || nombre.startsWith('/')) return nombre
  return `${CARPETA_FOTOS}/${nombre}`
}

/** Devuelve los bloques con toda referencia a una foto ya convertida en URL. */
function conFotosResueltas(bloques) {
  const resueltos = {}

  for (const [clave, contenido] of Object.entries(bloques)) {
    resueltos[clave] = {
      ...contenido,
      ...(contenido.imagen ? { imagen: urlDeFoto(contenido.imagen) } : {}),
      ...(Array.isArray(contenido.items)
        ? {
            items: contenido.items.map((item) =>
              item?.imagen ? { ...item, imagen: urlDeFoto(item.imagen) } : item,
            ),
          }
        : {}),
    }
  }

  return resueltos
}

/** Contenido completo de la vista «Conoce Itagüí». */
export async function conoce(idioma = 'ES') {
  const filas = await repositorio.bloquesDePagina('conoce', idioma)
  if (!filas.length) throw new ErrorNoEncontrado('Todavía no hay contenido publicado')

  const bloques = conFotosResueltas(porBloque(filas))
  const portada = bloques.portada ?? {}
  const ultimaEdicion = filas.reduce(
    (masReciente, f) => (f.fechaActualizacion > masReciente ? f.fechaActualizacion : masReciente),
    filas[0].fechaActualizacion,
  )

  return {
    bloques,
    /// El orden lo decide el panel, no el frontend.
    orden: filas.map((f) => f.bloque),
    actualizadoEl: ultimaEdicion,
    seo: {
      ...meta({
        titulo: portada.titulo ? `${portada.titulo} · Conoce Itagüí` : 'Conoce Itagüí',
        descripcion:
          portada.subtitulo ??
          'Historia, cifras, hitos y comunas del municipio de Itagüí, Antioquia.',
        ruta: '/conoce',
        tipo: 'article',
        imagen: portada.imagen,
        actualizadoEl: ultimaEdicion,
      }),
      jsonLd: [
        migas([
          { texto: 'Inicio', ruta: '/' },
          { texto: 'Conoce Itagüí' },
        ]),
      ],
    },
  }
}

/** Enlaces y textos legales del pie de página. */
export async function pieDePagina(idioma = 'ES') {
  const filas = await repositorio.bloquesDePagina('pie', idioma)
  return { bloques: porBloque(filas) }
}
