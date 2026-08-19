/**
 * Administracion de categorias.
 *
 * Son pocas y cambian poco, pero las fichas cuelgan de ellas: por eso una
 * categoria con sitios no se elimina, se desactiva. Desactivar la saca de los
 * filtros del portal sin dejar huerfanas las fichas que ya la usaban.
 */

import { ErrorNoEncontrado, ErrorReglaDeNegocio } from '../../shared/errors/index.js'
import { exigir } from '../../shared/lib/permisos.js'
import { registrarDesde, calcularCambios } from '../../shared/lib/auditoria.js'
import { slugUnico, aSlug } from '../../shared/lib/slug.js'
import prisma from '../../shared/lib/prisma.js'
import * as repositorio from './categorias.admin.repository.js'

const aFila = (categoria) => ({
  id: categoria.id,
  slug: categoria.slug,
  nombre: categoria.nombre,
  descripcion: categoria.descripcion,
  icono: categoria.icono,
  color: categoria.color,
  orden: categoria.orden,
  activa: categoria.activa,
  tipo: categoria.tipo,
  totalSitios: categoria._count?.sitios ?? 0,
  totalSolicitudes: categoria._count?.solicitudes ?? 0,
  actualizadoEl: categoria.fechaActualizacion,
})

export async function listar(usuario, consulta) {
  exigir(usuario, 'panel.ver')
  const categorias = await repositorio.listar(consulta.tipo)
  return { datos: categorias.map(aFila) }
}

async function exigirCategoria(id) {
  const categoria = await repositorio.porId(id)
  if (!categoria) throw new ErrorNoEncontrado('No encontramos esa categoría')
  return categoria
}

export async function detalle(usuario, id) {
  exigir(usuario, 'panel.ver')
  return aFila(await exigirCategoria(id))
}

export async function crear(usuario, datos, req) {
  exigir(usuario, 'categorias.escribir')

  const { slug, orden, ...campos } = datos
  const categoria = await repositorio.crear({
    ...campos,
    slug: await slugUnico(prisma.categoria, slug ? aSlug(slug) : datos.nombre),
    orden: orden ?? (await repositorio.siguienteOrden(datos.tipo ?? 'SITIO')),
  })

  await registrarDesde(req, {
    accion: 'crear',
    entidad: 'categoria',
    entidadId: categoria.id,
    cambios: { despues: { nombre: categoria.nombre, slug: categoria.slug } },
  })

  return aFila(categoria)
}

export async function actualizar(usuario, id, datos, req) {
  exigir(usuario, 'categorias.escribir')
  const antes = await exigirCategoria(id)

  const { slug, ...campos } = datos
  const nuevoSlug = slug ? await slugUnico(prisma.categoria, aSlug(slug), id) : undefined

  const categoria = await repositorio.actualizar(id, {
    ...campos,
    ...(nuevoSlug ? { slug: nuevoSlug } : {}),
  })

  await registrarDesde(req, {
    accion: 'actualizar',
    entidad: 'categoria',
    entidadId: id,
    cambios: calcularCambios(aFila(antes), aFila(categoria)),
  })

  return aFila(categoria)
}

/** Reordenamiento por arrastre: llega la lista de ids en su nuevo orden. */
export async function reordenar(usuario, ids, req) {
  exigir(usuario, 'categorias.escribir')

  const existentes = await repositorio.listar()
  const conocidos = new Set(existentes.map((c) => c.id))
  const desconocido = ids.find((id) => !conocidos.has(id))
  if (desconocido) throw new ErrorNoEncontrado(`La categoría ${desconocido} no existe`)

  await repositorio.reordenar(ids.map((id, indice) => ({ id, orden: indice + 1 })))

  await registrarDesde(req, {
    accion: 'reordenar',
    entidad: 'categoria',
    cambios: { despues: { orden: ids } },
  })

  return { datos: (await repositorio.listar()).map(aFila), mensaje: 'Orden guardado' }
}

/**
 * Elimina una categoria.
 *
 * Solo si esta vacia. Con fichas dentro no hay borrado limpio posible: lo que
 * el panel debe ofrecer es desactivarla.
 */
export async function eliminar(usuario, id, req) {
  exigir(usuario, 'categorias.escribir')
  const categoria = await exigirCategoria(id)

  const usos = categoria._count.sitios + categoria._count.solicitudes
  if (usos) {
    throw new ErrorReglaDeNegocio(
      `«${categoria.nombre}» tiene ${categoria._count.sitios} ficha(s) y ${categoria._count.solicitudes} solicitud(es). Desactívala en vez de eliminarla`,
      null,
      'CATEGORIA_EN_USO',
    )
  }

  await repositorio.eliminar(id)
  await registrarDesde(req, {
    accion: 'eliminar',
    entidad: 'categoria',
    entidadId: id,
    cambios: { antes: { nombre: categoria.nombre, slug: categoria.slug } },
  })

  return { eliminado: true, mensaje: `Se eliminó la categoría «${categoria.nombre}»` }
}
