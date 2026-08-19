/**
 * Envoltura de controladores asincronos.
 *
 * Express 4 no atrapa el rechazo de una promesa: sin esto, un `await` que
 * falla deja la peticion colgada. Todos los controladores se montan asi.
 */

/** @param {(req, res, next) => Promise<any>} manejador */
export const asinc = (manejador) => (req, res, next) =>
  Promise.resolve(manejador(req, res, next)).catch(next)

export default asinc
