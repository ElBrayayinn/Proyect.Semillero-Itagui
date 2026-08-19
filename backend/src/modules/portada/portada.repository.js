/** Acceso a datos de la portada. */

import prisma from '../../shared/lib/prisma.js'

export const bloques = (idioma = 'ES') =>
  prisma.contenidoPagina.findMany({
    where: { pagina: 'portada', idioma },
    orderBy: { orden: 'asc' },
    select: { bloque: true, datos: true, fechaActualizacion: true },
  })

/**
 * Reseñas aprobadas para la tira de testimonios.
 *
 * Solo cuatro estrellas o mas: la portada muestra lo que la ciudad hace bien.
 * Las de tres o menos siguen contando en el promedio de su ficha, que es donde
 * corresponde, y donde el visitante las lee junto al resto.
 */
export const testimonios = (limite) =>
  prisma.resena.findMany({
    where: { estado: 'APROBADA', calificacion: { gte: 4 }, comentario: { not: null } },
    orderBy: [{ calificacion: 'desc' }, { fechaCreacion: 'desc' }],
    take: limite,
    select: {
      calificacion: true,
      comentario: true,
      nombreVisitante: true,
      fechaCreacion: true,
      sitio: { select: { slug: true, nombre: true } },
    },
  })

/** Cifras vivas: no se escriben a mano en ningun lado. */
export async function conteos() {
  const inicioDeAnio = new Date(new Date().getFullYear(), 0, 1)

  const [sitios, eventos, recorridos, resenas, promedio] = await Promise.all([
    prisma.sitio.count({ where: { estado: 'PUBLICADO' } }),
    prisma.evento.count({ where: { estado: 'PUBLICADO', fecha: { gte: inicioDeAnio } } }),
    prisma.recorrido.count({ where: { estado: 'PUBLICADO' } }),
    prisma.resena.count({ where: { estado: 'APROBADA' } }),
    prisma.resena.aggregate({ where: { estado: 'APROBADA' }, _avg: { calificacion: true } }),
  ])

  return { sitios, eventos, recorridos, resenas, promedio: promedio._avg.calificacion }
}
