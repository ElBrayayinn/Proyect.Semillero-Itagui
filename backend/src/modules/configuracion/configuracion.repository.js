/** Acceso a la tabla clave-valor de configuracion. */

import prisma from '../../shared/lib/prisma.js'

export const todas = () => prisma.configuracion.findMany({ orderBy: { clave: 'asc' } })

export const publicas = () =>
  prisma.configuracion.findMany({ where: { publica: true }, orderBy: { clave: 'asc' } })

export const porClave = (clave) => prisma.configuracion.findUnique({ where: { clave } })

/**
 * Tamano del inventario publicado.
 *
 * Lo pide el portal en cada carga para escribir «24 sitios» o «12 recorridos»
 * sin que nadie tenga que teclear el numero. Son tres `count` sobre indices;
 * la alternativa —guardarlos en `configuracion`— los dejaria desfasados el dia
 * que alguien publique un sitio y se olvide de actualizarlos.
 *
 * Los eventos se cuentan desde hoy hacia adelante, no todos los del ano: la
 * cifra la usa el menu para decir cuanto queda por venir, y un numero que
 * incluyera lo ya celebrado prometeria planes que ya pasaron. Por eso la clave
 * se llama `eventosProximos` y no `eventos`.
 */
export async function totalesPublicados() {
  const [sitios, recorridos, eventosProximos] = await prisma.$transaction([
    prisma.sitio.count({ where: { estado: 'PUBLICADO' } }),
    prisma.recorrido.count({ where: { estado: 'PUBLICADO' } }),
    prisma.evento.count({ where: { estado: 'PUBLICADO', fecha: { gte: new Date() } } }),
  ])
  return { sitios, recorridos, eventosProximos }
}

export const guardar = (clave, valor, tipo = 'json') =>
  prisma.configuracion.upsert({
    where: { clave },
    update: { valor },
    create: { clave, valor, tipo },
  })
