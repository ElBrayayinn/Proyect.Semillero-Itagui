/** Acceso al contenido editorial administrable. */

import prisma from '../../shared/lib/prisma.js'

export const bloquesDePagina = (pagina, idioma = 'ES') =>
  prisma.contenidoPagina.findMany({
    where: { pagina, idioma },
    orderBy: { orden: 'asc' },
    select: { bloque: true, orden: true, datos: true, fechaActualizacion: true },
  })

export const bloque = (pagina, nombre, idioma = 'ES') =>
  prisma.contenidoPagina.findUnique({
    where: { pagina_bloque_idioma: { pagina, bloque: nombre, idioma } },
  })

/**
 * Guarda un bloque completo.
 *
 * Es un `upsert` y no un `update` porque el panel puede crear un bloque que
 * todavia no existe —un aviso temporal en la portada, por ejemplo— sin que
 * nadie tenga que sembrarlo antes en la base.
 */
export const guardarBloque = ({ pagina, bloque: nombre, idioma = 'ES', datos, orden }) =>
  prisma.contenidoPagina.upsert({
    where: { pagina_bloque_idioma: { pagina, bloque: nombre, idioma } },
    update: { datos, ...(orden === undefined ? {} : { orden }) },
    create: { pagina, bloque: nombre, idioma, datos, orden: orden ?? 0 },
  })

export const eliminarBloque = (pagina, nombre, idioma = 'ES') =>
  prisma.contenidoPagina.delete({
    where: { pagina_bloque_idioma: { pagina, bloque: nombre, idioma } },
  })

/** Reordena varios bloques de una pagina en una sola transaccion. */
export const reordenar = (pagina, idioma, ordenes) =>
  prisma.$transaction(
    ordenes.map(({ bloque: nombre, orden }) =>
      prisma.contenidoPagina.update({
        where: { pagina_bloque_idioma: { pagina, bloque: nombre, idioma } },
        data: { orden },
      }),
    ),
  )
