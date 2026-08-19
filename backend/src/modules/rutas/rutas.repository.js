/** Caché de rutas y datos que el proxy necesita de la base. */

import prisma from '../../shared/lib/prisma.js'

/** Devuelve la respuesta cacheada si sigue vigente. */
export async function buscarEnCache(llave) {
  const fila = await prisma.cacheRuta.findUnique({ where: { llave } })
  if (!fila) return null
  /// Vencida: se ignora y se deja para que la purga diaria la barra.
  if (fila.expira <= new Date()) return null
  return fila.respuesta
}

/** Guarda o refresca una entrada. La llave es única, así que va por upsert. */
export const guardarEnCache = (llave, modo, respuesta, expira) =>
  prisma.cacheRuta.upsert({
    where: { llave },
    update: { respuesta, expira, modo },
    create: { llave, modo, respuesta, expira },
  })

/** Limpia lo vencido. La llama la tarea diaria. */
export const purgarCache = () =>
  prisma.cacheRuta.deleteMany({ where: { expira: { lt: new Date() } } })

export const contarCache = () => prisma.cacheRuta.count()

/** Sitio publicado con coordenadas: el destino de una ruta. */
export const sitioPublicado = (id) =>
  prisma.sitio.findFirst({
    where: { id, estado: 'PUBLICADO' },
    select: {
      id: true,
      slug: true,
      nombre: true,
      direccion: true,
      latitud: true,
      longitud: true,
      comuna: true,
    },
  })

/** Recorrido publicado con sus paradas en orden. */
export const recorridoPublicado = (id) =>
  prisma.recorrido.findFirst({
    where: { id, estado: 'PUBLICADO' },
    select: {
      id: true,
      slug: true,
      nombre: true,
      tipo: true,
      duracionDeclaradaMinutos: true,
      paradas: {
        orderBy: { orden: 'asc' },
        select: {
          orden: true,
          tiempoEstanciaMinutos: true,
          sitio: {
            select: { id: true, slug: true, nombre: true, latitud: true, longitud: true },
          },
        },
      },
    },
  })

/** Sitios publicados por id, para las rutas y matrices a la carta. */
export const sitiosPublicados = (ids) =>
  prisma.sitio.findMany({
    where: { id: { in: ids }, estado: 'PUBLICADO' },
    select: { id: true, slug: true, nombre: true, latitud: true, longitud: true },
  })
