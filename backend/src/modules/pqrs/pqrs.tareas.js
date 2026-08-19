/**
 * Tarea diaria de plazos.
 *
 * El panel muestra «vence hoy» o «vence en 2 días» y las tarjetas del resumen
 * cuentan lo que vence esta semana. Esos numeros se recalculan al vuelo en
 * cada consulta —un plazo mal contado no puede depender de que un job haya
 * corrido—, pero la columna `diasHabilesRestantes` se guarda igual porque
 * permite ordenar y filtrar en SQL sin traerse la tabla entera.
 *
 * Corre una vez al dia, poco despues de la medianoche de Colombia.
 */

import { diasHabilesEntre, diaDelPlazo } from '../../shared/utils/dias-habiles.js'
import { hoyUTC } from '../../shared/utils/fechas.js'
import logger from '../../shared/lib/logger.js'
import * as repositorio from './pqrs.repository.js'

/**
 * Recalcula los dias habiles restantes de las PQRS abiertas.
 * @returns {Promise<{revisadas:number, actualizadas:number, vencidas:number}>}
 */
export async function recalcularPlazos() {
  const abiertas = await repositorio.abiertasConPlazo()
  const hoy = hoyUTC()

  let actualizadas = 0
  let vencidas = 0

  for (const pqrs of abiertas) {
    const restantes = diasHabilesEntre(hoy, diaDelPlazo(pqrs.fechaLimite))
    if (restantes < 0) vencidas += 1
    if (restantes === pqrs.diasHabilesRestantes) continue

    await repositorio.guardarDiasRestantes(pqrs.id, restantes)
    actualizadas += 1
  }

  const resultado = { revisadas: abiertas.length, actualizadas, vencidas }
  logger.info(
    `Plazos de PQRS recalculados: ${actualizadas} de ${abiertas.length} cambiaron · ${vencidas} vencidas`,
  )
  return resultado
}

export default recalcularPlazos
