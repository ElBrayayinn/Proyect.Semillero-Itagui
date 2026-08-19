/**
 * Orden de las paradas.
 *
 * El diseno lo pide asi: con pocas paradas se prueban todas las
 * combinaciones —es exacto y barato—, y a partir de seis se usa vecino mas
 * cercano con mejora 2-opt, que llega muy cerca del optimo sin que el servidor
 * se quede pensando.
 *
 * El primer punto es donde esta el visitante y no se mueve. El ultimo si:
 * quien planifica un paseo no exige terminar en un sitio concreto, y forzarlo
 * empeoraria el recorrido sin motivo.
 */

import { distanciaMetros } from '../../shared/utils/distancias.js'

/** A partir de aqui la fuerza bruta deja de ser razonable. */
export const LIMITE_FUERZA_BRUTA = 6

/** Matriz de distancias en linea recta entre todos los puntos. */
export function matrizDeDistancias(puntos) {
  return puntos.map((a) => puntos.map((b) => distanciaMetros(a, b) ?? 0))
}

/** Metros que suma un recorrido dado su orden de visita. */
export function largoDelOrden(orden, matriz) {
  let total = 0
  for (let i = 1; i < orden.length; i += 1) total += matriz[orden[i - 1]][orden[i]]
  return total
}

/** Todas las permutaciones posibles de los indices intermedios. */
function* permutaciones(lista) {
  if (lista.length <= 1) {
    yield lista
    return
  }
  for (let i = 0; i < lista.length; i += 1) {
    const resto = [...lista.slice(0, i), ...lista.slice(i + 1)]
    for (const cola of permutaciones(resto)) yield [lista[i], ...cola]
  }
}

/** Prueba todos los ordenes y devuelve el mas corto. Exacto. */
function fuerzaBruta(matriz, total) {
  const intermedios = Array.from({ length: total - 1 }, (_, i) => i + 1)
  let mejor = [0, ...intermedios]
  let mejorLargo = largoDelOrden(mejor, matriz)

  for (const combinacion of permutaciones(intermedios)) {
    const candidato = [0, ...combinacion]
    const largo = largoDelOrden(candidato, matriz)
    if (largo < mejorLargo) {
      mejor = candidato
      mejorLargo = largo
    }
  }

  return mejor
}

/** Desde el punto de partida, siempre al mas cercano que quede. */
function vecinoMasCercano(matriz, total) {
  const visitados = new Set([0])
  const orden = [0]

  while (orden.length < total) {
    const actual = orden[orden.length - 1]
    let siguiente = -1
    let minima = Infinity

    for (let i = 0; i < total; i += 1) {
      if (visitados.has(i)) continue
      if (matriz[actual][i] < minima) {
        minima = matriz[actual][i]
        siguiente = i
      }
    }

    orden.push(siguiente)
    visitados.add(siguiente)
  }

  return orden
}

/**
 * Mejora 2-opt: deshace los cruces del recorrido.
 *
 * El vecino mas cercano deja tramos que se cruzan porque decide mirando solo
 * un paso adelante; invertir el trozo entre dos paradas los desanuda.
 */
function dosOpt(orden, matriz) {
  const mejorado = [...orden]
  let mejora = true

  while (mejora) {
    mejora = false
    for (let i = 1; i < mejorado.length - 1; i += 1) {
      for (let j = i + 1; j < mejorado.length; j += 1) {
        const candidato = [
          ...mejorado.slice(0, i),
          ...mejorado.slice(i, j + 1).reverse(),
          ...mejorado.slice(j + 1),
        ]
        if (largoDelOrden(candidato, matriz) < largoDelOrden(mejorado, matriz)) {
          mejorado.splice(0, mejorado.length, ...candidato)
          mejora = true
        }
      }
    }
  }

  return mejorado
}

/**
 * Ordena los puntos para que el paseo sea lo mas corto posible.
 *
 * @param {Array<{lat:number, lng:number}>} puntos El primero es el punto de partida.
 * @returns {{orden:number[], metros:number, metodo:'exacto'|'heuristico'}}
 *   `orden` son los indices de `puntos` en el orden de visita.
 */
export function ordenarPorCercania(puntos) {
  const total = puntos.length
  if (total <= 2) {
    const matriz = matrizDeDistancias(puntos)
    const orden = puntos.map((_, i) => i)
    return { orden, metros: largoDelOrden(orden, matriz), metodo: 'exacto' }
  }

  const matriz = matrizDeDistancias(puntos)

  const orden =
    total <= LIMITE_FUERZA_BRUTA
      ? fuerzaBruta(matriz, total)
      : dosOpt(vecinoMasCercano(matriz, total), matriz)

  return {
    orden,
    metros: largoDelOrden(orden, matriz),
    metodo: total <= LIMITE_FUERZA_BRUTA ? 'exacto' : 'heuristico',
  }
}
