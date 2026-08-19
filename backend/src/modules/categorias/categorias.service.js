/**
 * Categorias del inventario.
 *
 * Son ocho y cambian poco, pero salen de la base igual que todo lo demas: en
 * el frontend no puede quedar ni un nombre ni un color quemado.
 */

import { ErrorNoEncontrado } from '../../shared/errors/index.js'
import * as repositorio from './categorias.repository.js'

/** Forma con la que viaja una categoria a cualquier vista. */
export const aTarjeta = (categoria) => ({
  id: categoria.id,
  slug: categoria.slug,
  nombre: categoria.nombre,
  descripcion: categoria.descripcion,
  icono: categoria.icono,
  color: categoria.color,
  orden: categoria.orden,
  totalSitios: categoria._count?.sitios ?? undefined,
})

/** Listado publico: solo activas y solo del inventario de sitios. */
export async function listar() {
  const categorias = await repositorio.activas('SITIO')
  return categorias.map(aTarjeta)
}

/** Resuelve un slug a su categoria; lanza 404 si no existe. */
export async function exigirPorSlug(slug) {
  const categoria = await repositorio.porSlug(slug)
  if (!categoria) throw new ErrorNoEncontrado(`No existe la categoría «${slug}»`)
  return categoria
}

/**
 * Resuelve un identificador que puede venir como id o como slug: el
 * formulario publico manda el id de un desplegable, y las URL del portal
 * mandan el slug.
 */
export async function exigirPorSlugOId(identificador) {
  const categoria = Number.isFinite(Number(identificador))
    ? await repositorio.porId(Number(identificador))
    : await repositorio.porSlug(String(identificador))

  if (!categoria || !categoria.activa) {
    throw new ErrorNoEncontrado('Esa categoría no existe o ya no está disponible')
  }
  return categoria
}
