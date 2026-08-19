/**
 * Cliente de Prisma unico para todo el proceso.
 *
 * Es el unico archivo que instancia PrismaClient: los repositories lo importan
 * de aqui, y nadie fuera de un repository deberia importarlo.
 */

import { PrismaClient } from '@prisma/client'

import config from '../../config/index.js'
import logger from './logger.js'

export const prisma = new PrismaClient({
  log: config.entorno === 'development' ? ['warn', 'error'] : ['error'],
})

/** Cierra la conexion al apagar el servidor. */
export async function cerrarPrisma() {
  await prisma.$disconnect()
  logger.info('Conexión a MySQL cerrada')
}

export default prisma
