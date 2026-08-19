/**
 * Slugs de URL. Se generan del nombre y se pueden editar a mano desde el panel
 * como "URL amigable"; ante colision se anade sufijo numerico.
 */

const DIACRITICOS = /[\u0300-\u036f]/g

/** "Zona gastronómica Calle 50" → "zona-gastronomica-calle-50" */
export function aSlug(texto) {
  return String(texto ?? '')
    .normalize('NFD')
    .replace(DIACRITICOS, '')
    .replace(/[ñÑ]/g, 'n')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 150)
}

/**
 * Slug unico dentro de una tabla.
 *
 * @param {object} delegado Delegado de Prisma con `findFirst` (p. ej. prisma.sitio).
 * @param {string} texto Nombre del que partir.
 * @param {number|null} idExcluido Id del propio registro, al editar.
 * @returns {Promise<string>}
 */
export async function slugUnico(delegado, texto, idExcluido = null) {
  const base = aSlug(texto) || 'sin-nombre'
  let candidato = base

  for (let n = 2; ; n += 1) {
    const existente = await delegado.findFirst({
      where: { slug: candidato, ...(idExcluido ? { id: { not: idExcluido } } : {}) },
      select: { id: true },
    })
    if (!existente) return candidato
    candidato = `${base}-${n}`
  }
}

/** Normaliza texto para busquedas tolerantes a tildes y mayusculas. */
export function normalizar(texto) {
  return String(texto ?? '')
    .normalize('NFD')
    .replace(DIACRITICOS, '')
    .toLowerCase()
    .trim()
}
