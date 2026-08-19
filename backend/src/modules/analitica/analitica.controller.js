/** Controlador del registro publico de analitica. */

import { registrarDesde } from './analitica.service.js'

/**
 * Registro no bloqueante: se responde 204 sin esperar a la escritura. El
 * frontend lo llama con `navigator.sendBeacon` o con un fetch que no espera,
 * y no debe quedarse colgado por una estadistica.
 */
export function registrar(req, res) {
  registrarDesde(req, req.validado.cuerpo)
  res.status(204).end()
}
