/**
 * Editor del contenido editorial.
 *
 * Es la otra mitad de la regla del diseno: si ningun texto puede estar quemado
 * en el frontend, entonces todos tienen que ser editables desde el panel. Sin
 * esto, «editable» era una promesa que solo cumplia el seed.
 *
 * Cada guardado invalida dos caches, y por razones distintas: la del portada /
 * conoce, porque el contenido cambio, y la del sitemap, porque `lastmod` de las
 * paginas estaticas sale de la fecha de este mismo contenido.
 */

import { ErrorNoEncontrado } from '../../shared/errors/index.js'
import { registrarDesde } from '../../shared/lib/auditoria.js'
import { invalidar as invalidarSitemap } from '../seo/seo.service.js'
import * as repositorio from './conoce.repository.js'

/**
 * Bloques de una pagina, tal como estan guardados.
 * @param {string} pagina
 * @param {string} idioma
 */
export async function bloques(pagina, idioma = 'ES') {
  const filas = await repositorio.bloquesDePagina(pagina, idioma)
  return { pagina, idioma, bloques: filas }
}

/**
 * Guarda un bloque completo, no un campo.
 *
 * Reemplazar entero y no fusionar es deliberado: quitar un hito de la linea de
 * tiempo tiene que ser posible, y con una fusion profunda solo se pueden anadir
 * cosas o dejarlas vacias, nunca borrarlas.
 *
 * @param {import('express').Request} req Para la bitacora: quien y desde donde.
 * @param {{pagina:string, bloque:string, idioma:string, datos:object, orden?:number}} entrada
 */
export async function guardar(req, { pagina, bloque, idioma = 'ES', datos, orden }) {
  const anterior = await repositorio.bloque(pagina, bloque, idioma)

  const fila = await repositorio.guardarBloque({ pagina, bloque, idioma, datos, orden })

  await registrarDesde(req, {
    accion: anterior ? 'CONTENIDO_EDITADO' : 'CONTENIDO_CREADO',
    entidad: 'ContenidoPagina',
    entidadId: fila.id,
    cambios: { pagina, bloque, idioma },
  })

  invalidarSitemap()
  return fila
}

/** Elimina un bloque. */
export async function eliminar(req, { pagina, bloque, idioma = 'ES' }) {
  const fila = await repositorio.bloque(pagina, bloque, idioma)
  if (!fila) throw new ErrorNoEncontrado('Ese bloque no existe en esta página')

  await repositorio.eliminarBloque(pagina, bloque, idioma)

  await registrarDesde(req, {
    accion: 'CONTENIDO_ELIMINADO',
    entidad: 'ContenidoPagina',
    entidadId: fila.id,
    cambios: { pagina, bloque, idioma },
  })

  invalidarSitemap()
  return { mensaje: 'Bloque eliminado' }
}

/** Cambia el orden en que la pagina publica pinta sus bloques. */
export async function reordenar(req, { pagina, idioma = 'ES', bloques: ordenes }) {
  await repositorio.reordenar(pagina, idioma, ordenes)

  await registrarDesde(req, {
    accion: 'CONTENIDO_REORDENADO',
    entidad: 'ContenidoPagina',
    entidadId: null,
    cambios: { pagina, idioma, orden: ordenes.map((o) => o.bloque) },
  })

  invalidarSitemap()
  return bloques(pagina, idioma)
}
