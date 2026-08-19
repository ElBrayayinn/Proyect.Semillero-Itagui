/**
 * Forma de las respuestas de la API.
 *
 * Todo listado responde `{datos, paginacion:{pagina, limite, total, totalPaginas}}`.
 * Los detalles responden el objeto directo. Los errores los arma el manejador
 * central. No hay una tercera forma.
 */

export const LIMITE_POR_DEFECTO = 12
export const LIMITE_MAXIMO = 100

/**
 * Lee `pagina` y `limite` de la consulta y devuelve tambien el salto para Prisma.
 * @param {{pagina?:number|string, limite?:number|string}} consulta
 */
export function paginacionDe(consulta = {}) {
  const pagina = Math.max(1, Number(consulta.pagina) || 1)
  const limite = Math.min(LIMITE_MAXIMO, Math.max(1, Number(consulta.limite) || LIMITE_POR_DEFECTO))
  return { pagina, limite, salto: (pagina - 1) * limite }
}

/**
 * Envuelve un listado.
 * @param {Array} datos
 * @param {{pagina:number, limite:number}} paginacion
 * @param {number} total
 */
export function listado(datos, { pagina, limite }, total) {
  return {
    datos,
    paginacion: {
      pagina,
      limite,
      total,
      totalPaginas: limite > 0 ? Math.ceil(total / limite) : 0,
    },
  }
}

/** Quita las claves nulas o indefinidas de un objeto plano de respuesta. */
export function sinVacios(objeto) {
  return Object.fromEntries(Object.entries(objeto).filter(([, v]) => v !== null && v !== undefined))
}

/** Decimal de Prisma → number, cuidando los nulos. */
export const aNumero = (valor) => (valor === null || valor === undefined ? null : Number(valor))
