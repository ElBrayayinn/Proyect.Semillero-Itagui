import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'

import {
  leerGuardados,
  escribirGuardados,
  leerRecorrido,
  escribirRecorrido,
  leerCodigo,
  escribirCodigo,
} from './planeacion.js'

/**
 * Lo que el visitante ha marcado, disponible en todo el portal.
 *
 * Va en un contexto y no en el estado de cada vista porque el mismo dato lo
 * necesitan tres sitios a la vez: el botón «Guardar» de la ficha, el contador
 * del encabezado y la vista «Mi recorrido». Con estado local, marcar un sitio
 * en la ficha no encendería el contador del header.
 *
 * Se guardan la ficha mínima (slug, nombre, foto) y no solo el identificador,
 * para que la lista se pueda pintar sin pedir veinte veces la API al abrir la
 * vista. Es duplicación deliberada, y por eso «Mi recorrido» refresca los datos
 * contra el servidor cuando se abre.
 */

const Contexto = createContext(null)

/** Lo justo para pintar una tarjeta sin volver a consultar. */
const aMarcador = (sitio) => ({
  id: sitio.id,
  slug: sitio.slug,
  nombre: sitio.nombre,
  comuna: sitio.comuna ?? null,
  categoria: sitio.categoria?.nombre ?? null,
  imagen: sitio.imagen?.url ?? null,
  alt: sitio.imagen?.alt ?? null,
})

/** Tope del plan, el mismo que acepta la API al reordenar paradas. */
export const MAXIMO_PARADAS = 15

export function ProveedorMiRecorrido({ children }) {
  const [guardados, setGuardados] = useState(leerGuardados)
  const [paradas, setParadas] = useState(leerRecorrido)
  const [codigo, setCodigo] = useState(leerCodigo)

  useEffect(() => escribirGuardados(guardados), [guardados])
  useEffect(() => escribirRecorrido(paradas), [paradas])
  useEffect(() => escribirCodigo(codigo), [codigo])

  const alternarGuardado = useCallback((sitio) => {
    setGuardados((lista) =>
      lista.some((s) => s.slug === sitio.slug)
        ? lista.filter((s) => s.slug !== sitio.slug)
        : [...lista, aMarcador(sitio)],
    )
  }, [])

  const alternarParada = useCallback((sitio) => {
    setParadas((lista) => {
      if (lista.some((s) => s.slug === sitio.slug)) {
        return lista.filter((s) => s.slug !== sitio.slug)
      }
      // Añadir la parada dieciséis en silencio haría que el plan se guardara
      // recortado sin que nadie lo dijera.
      if (lista.length >= MAXIMO_PARADAS) return lista
      return [...lista, aMarcador(sitio)]
    })
  }, [])

  const reordenar = useCallback((desde, hasta) => {
    setParadas((lista) => {
      const copia = [...lista]
      const [movida] = copia.splice(desde, 1)
      copia.splice(hasta, 0, movida)
      return copia
    })
  }, [])

  const vaciar = useCallback(() => {
    setParadas([])
    setCodigo(null)
  }, [])

  /**
   * Reemplaza el plan del cliente por el que devolvió el servidor. Se llama al
   * generar o al abrir un plan por su código: manda el servidor, que es quien
   * calculó el orden y los tiempos.
   */
  const adoptarPlan = useCallback((plan) => {
    if (!plan) return
    setCodigo(plan.codigo ?? null)
    setParadas(
      (plan.paradas ?? []).map((parada) => aMarcador(parada.sitio ?? parada)),
    )
  }, [])

  const valor = useMemo(
    () => ({
      guardados,
      paradas,
      codigo,
      estaGuardado: (slug) => guardados.some((s) => s.slug === slug),
      estaEnRecorrido: (slug) => paradas.some((s) => s.slug === slug),
      alternarGuardado,
      alternarParada,
      reordenar,
      vaciar,
      adoptarPlan,
      lleno: paradas.length >= MAXIMO_PARADAS,
    }),
    [guardados, paradas, codigo, alternarGuardado, alternarParada, reordenar, vaciar, adoptarPlan],
  )

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>
}

export function useMiRecorrido() {
  const valor = useContext(Contexto)
  if (!valor) throw new Error('useMiRecorrido necesita estar dentro de ProveedorMiRecorrido')
  return valor
}

export default useMiRecorrido
