/**
 * Arranque del servidor.
 *
 * Comprueba lo que se puede comprobar antes de aceptar peticiones (base de
 * datos, carpeta de almacenamiento, SMTP) y se apaga con orden ante SIGINT y
 * SIGTERM: deja de aceptar conexiones, termina las que estan en curso y cierra
 * MySQL.
 */

import app from './app.js'
import config from './config/index.js'
import logger from './shared/lib/logger.js'
import prisma, { cerrarPrisma } from './shared/lib/prisma.js'
import almacenamiento from './shared/lib/almacenamiento.js'
import { verificarCorreo } from './shared/lib/correo.js'
import { cadaDiaA } from './shared/lib/programador.js'
import { recalcularPlazos } from './modules/pqrs/pqrs.tareas.js'
import { purgarCache } from './modules/rutas/rutas.service.js'
import { purgarPlanes } from './modules/planificador/planificador.service.js'

async function arrancar() {
  await prisma.$queryRaw`SELECT 1`
  logger.info('Conexión a MySQL establecida')

  await almacenamiento.preparar()
  await verificarCorreo()

  // Plazos de ley: se recalculan a las 00:30 de Colombia y tambien al
  // arrancar, por si el servidor estuvo caido a esa hora.
  const detenerTarea = cadaDiaA('recalcular plazos de PQRS', recalcularPlazos, {
    hora: 0,
    minuto: 30,
    alArrancar: true,
  })

  // Caché de rutas: las entradas vencidas se barren de madrugada. No corre al
  // arrancar porque una entrada vencida no molesta a nadie —la consulta ya la
  // ignora— y el arranque no tiene por qué esperar a un DELETE masivo.
  const detenerPurga = cadaDiaA('purgar la caché de rutas', purgarCache, {
    hora: 3,
    minuto: 15,
  })

  // Los planes de visita son de un dia concreto: pasada su vigencia no le
  // sirven a nadie y solo ocupan sitio.
  const detenerPurgaPlanes = cadaDiaA('purgar los planes caducados', purgarPlanes, {
    hora: 3,
    minuto: 30,
  })

  const servidor = app.listen(config.puerto, () => {
    logger.info(`API de Turismo Itagüí en http://localhost:${config.puerto}`)
    logger.info(`Entorno ${config.entorno} · portal en ${config.urlPortal}`)
  })

  const apagar = (senal) => {
    logger.info(`Señal ${senal}: cerrando el servidor`)
    detenerTarea()
    detenerPurga()
    detenerPurgaPlanes()
    servidor.close(async () => {
      await cerrarPrisma()
      process.exit(0)
    })
    /// Si algo se queda colgado, no se espera indefinidamente.
    setTimeout(() => process.exit(1), 10_000).unref()
  }

  process.on('SIGINT', () => apagar('SIGINT'))
  process.on('SIGTERM', () => apagar('SIGTERM'))
}

arrancar().catch(async (error) => {
  logger.error('No se pudo arrancar el servidor', { detalle: error.message, pila: error.stack })
  await cerrarPrisma().catch(() => {})
  process.exit(1)
})
