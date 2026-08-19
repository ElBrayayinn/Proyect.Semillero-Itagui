/**
 * Registro de eventos del servidor.
 *
 * En desarrollo escribe legible; en produccion escribe una linea JSON por
 * evento, que es lo que esperan los recolectores de la Alcaldia.
 */

import config from '../../config/index.js'
import { formatoHora } from '../utils/fechas.js'

const NIVELES = { depuracion: 10, info: 20, aviso: 30, error: 40 }
const NIVEL_MINIMO = config.entorno === 'test' ? NIVELES.error : NIVELES.depuracion

const COLORES = { depuracion: '\x1b[90m', info: '\x1b[36m', aviso: '\x1b[33m', error: '\x1b[31m' }
const RESET = '\x1b[0m'

function escribir(nivel, mensaje, datos) {
  if (NIVELES[nivel] < NIVEL_MINIMO) return

  if (config.esProduccion) {
    const linea = { nivel, mensaje, fecha: new Date().toISOString(), ...datos }
    process.stdout.write(`${JSON.stringify(linea)}\n`)
    return
  }

  const hora = formatoHora(new Date())
  const extra = datos && Object.keys(datos).length ? ` ${JSON.stringify(datos)}` : ''
  const salida = `${COLORES[nivel]}${hora}${RESET} ${mensaje}${extra}\n`
  if (nivel === 'error') process.stderr.write(salida)
  else process.stdout.write(salida)
}

export const logger = {
  depuracion: (mensaje, datos) => escribir('depuracion', mensaje, datos),
  info: (mensaje, datos) => escribir('info', mensaje, datos),
  aviso: (mensaje, datos) => escribir('aviso', mensaje, datos),
  error: (mensaje, datos) => escribir('error', mensaje, datos),
}

export default logger
