/**
 * Buscador del portal.
 *
 * Tres puertas con oficios distintos:
 *
 *  · `/api/buscar` es la vista de resultados: mezcla sitios, eventos y
 *    recorridos, los ordena por lo cerca que esta la coincidencia del nombre y
 *    registra el termino. Si no hay nada, registra `BUSQUEDA_SIN_RESULTADO`,
 *    que es como el panel descubre que falta contenido en el inventario.
 *  · `/api/buscar/sugerencias` alimenta el autocompletado del encabezado. Se
 *    dispara en cada pulsacion, asi que **no** registra analitica: si lo
 *    hiciera, escribir «ditaires» dejaria ocho busquedas registradas y la
 *    estadistica de terminos seria basura.
 *  · `/api/buscar/populares` es «lo mas buscado», que sale de esa misma
 *    analitica.
 */

import { paginacionDe, listado, aNumero } from '../../shared/utils/respuestas.js'
import { normalizar } from '../../shared/lib/slug.js'
import { fechaLocalISO, formatoLargo } from '../../shared/utils/fechas.js'
import { duracionTexto } from '../../shared/utils/distancias.js'
import * as repositorio from './busqueda.repository.js'
import * as analitica from '../analitica/analitica.service.js'

/** Desde cuantos caracteres tiene sentido buscar. */
export const MINIMO_CARACTERES = 2

/**
 * Limpia el termino antes de meterlo en un LIKE.
 *
 * `%` y `_` son comodines de SQL y Prisma no los escapa: sin esto, buscar «%»
 * devolveria el inventario entero como si fuera una coincidencia.
 */
export function limpiarTermino(texto) {
  return String(texto ?? '')
    .replace(/[%_\\]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80)
}

const aImagen = (media) =>
  media
    ? { url: media.url, miniatura: media.urlMiniatura ?? media.url, alt: media.textoAlternativo ?? null }
    : null

const sinHtml = (texto) =>
  String(texto ?? '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

/**
 * Puntua una coincidencia.
 *
 * Quien escribe «dita» espera el Parque Ditaires arriba, no un evento cuya
 * descripcion menciona Ditaires de pasada. Por eso pesa mas el comienzo del
 * nombre que el nombre completo, y el nombre mas que el texto secundario.
 */
export function puntuar({ titulo, secundario, termino, destacado = false, calificacion = 0 }) {
  const t = normalizar(termino)
  const nombre = normalizar(titulo)
  const texto = normalizar(secundario)

  let puntos = 0
  if (nombre === t) puntos = 120
  else if (nombre.startsWith(t)) puntos = 100
  else if (new RegExp(`\\b${t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`).test(nombre)) puntos = 80
  else if (nombre.includes(t)) puntos = 60
  else if (texto.includes(t)) puntos = 35

  if (destacado) puntos += 6
  return puntos + Math.min(Number(calificacion) || 0, 5)
}

/** Resultado unificado: el frontend pinta la misma tarjeta para los tres tipos. */
const comoSitio = (sitio, termino) => ({
  tipo: 'sitio',
  id: sitio.id,
  slug: sitio.slug,
  titulo: sitio.nombre,
  resumen: sitio.entradilla,
  detalle: sitio.comuna,
  categoria: sitio.categoria,
  imagen: aImagen(sitio.imagenPortada),
  calificacion: aNumero(sitio.calificacionPromedio),
  totalResenas: sitio.totalResenas,
  ruta: `/sitios/${sitio.slug}`,
  puntaje: puntuar({
    titulo: sitio.nombre,
    secundario: `${sitio.entradilla} ${sitio.comuna ?? ''}`,
    termino,
    destacado: sitio.destacado,
    calificacion: sitio.calificacionPromedio,
  }),
})

const comoEvento = (evento, termino) => ({
  tipo: 'evento',
  id: evento.id,
  slug: evento.slug,
  titulo: evento.titulo,
  resumen: sinHtml(evento.descripcion).slice(0, 180) || null,
  detalle: formatoLargo(evento.fecha),
  fecha: evento.fecha,
  fechaISO: fechaLocalISO(evento.fecha),
  categoria: { slug: evento.categoriaEvento.toLowerCase(), nombre: evento.categoriaEvento },
  imagen: aImagen(evento.imagenPortada),
  cancelado: evento.estado === 'CANCELADO',
  ruta: `/agenda/${evento.slug}`,
  puntaje: puntuar({
    titulo: evento.titulo,
    secundario: sinHtml(evento.descripcion),
    termino,
  }),
})

const comoRecorrido = (recorrido, termino) => ({
  tipo: 'recorrido',
  id: recorrido.id,
  slug: recorrido.slug,
  titulo: recorrido.nombre,
  resumen: sinHtml(recorrido.descripcion).slice(0, 180) || null,
  detalle: `${recorrido._count.paradas} paradas · ${duracionTexto(recorrido.duracionDeclaradaMinutos) ?? 'duración por confirmar'}`,
  categoria: { slug: recorrido.tipo.toLowerCase(), nombre: recorrido.tipo },
  imagen: aImagen(recorrido.imagenPortada),
  ruta: `/recorridos/${recorrido.slug}`,
  puntaje: puntuar({
    titulo: recorrido.nombre,
    secundario: sinHtml(recorrido.descripcion),
    termino,
    destacado: recorrido.destacado,
  }),
})

/**
 * Busqueda general.
 *
 * @param {{q:string, tipo?:string, pagina?:number, limite?:number}} consulta
 * @param {{sesionId?:string|null, dispositivo?:string|null}} [contexto]
 */
export async function buscar(consulta, contexto = {}) {
  const termino = limpiarTermino(consulta.q)
  const paginacion = paginacionDe(consulta)

  if (termino.length < MINIMO_CARACTERES) {
    const vacio = listado([], paginacion, 0)
    vacio.termino = termino
    vacio.resumen = { sitios: 0, eventos: 0, recorridos: 0 }
    vacio.relacionadas = []
    return vacio
  }

  const quiere = (tipo) => !consulta.tipo || consulta.tipo === 'todo' || consulta.tipo === tipo

  const [enSitios, enEventos, enRecorridos] = await Promise.all([
    quiere('sitio') ? repositorio.sitios(termino) : [],
    quiere('evento') ? repositorio.eventos(termino) : [],
    quiere('recorrido') ? repositorio.recorridos(termino) : [],
  ])

  const resultados = [
    ...enSitios.map((s) => comoSitio(s, termino)),
    ...enEventos.map((e) => comoEvento(e, termino)),
    ...enRecorridos.map((r) => comoRecorrido(r, termino)),
  ].sort((a, b) => b.puntaje - a.puntaje || a.titulo.localeCompare(b.titulo, 'es'))

  const total = resultados.length
  const pagina = resultados.slice(paginacion.salto, paginacion.salto + paginacion.limite)

  // El termino se registra siempre; el «sin resultado» solo cuando de verdad
  // no hubo nada, que es la senal que el panel usa para detectar huecos.
  analitica.registrar({
    tipo: total === 0 ? 'BUSQUEDA_SIN_RESULTADO' : 'BUSQUEDA',
    termino,
    sesionId: contexto.sesionId ?? null,
    dispositivo: contexto.dispositivo ?? null,
  })

  const respuesta = listado(pagina, paginacion, total)
  respuesta.termino = termino
  respuesta.resumen = {
    sitios: enSitios.length,
    eventos: enEventos.length,
    recorridos: enRecorridos.length,
  }
  /// Estado vacio con salidas: el diseno pide sugerencias, no un callejon.
  respuesta.relacionadas = total === 0 ? await relacionadas(termino) : []

  return respuesta
}

/**
 * Sugerencias del autocompletado.
 *
 * Devuelve el texto partido en fragmentos marcados en vez de HTML con
 * `<mark>`: resaltar es cosa de la vista, y asi el frontend no tiene que
 * confiar en HTML que llega del servidor.
 */
export async function sugerencias(consulta) {
  const termino = limpiarTermino(consulta.q)
  if (termino.length < MINIMO_CARACTERES) return { termino, datos: [] }

  const limite = consulta.limite ?? 8

  const [enSitios, enEventos, enRecorridos, enCategorias, enComunas] = await Promise.all([
    repositorio.sitios(termino, 10),
    repositorio.eventos(termino, 6),
    repositorio.recorridos(termino, 6),
    repositorio.categorias(termino),
    repositorio.comunas(termino),
  ])

  const candidatos = [
    ...enSitios.map((s) => ({
      tipo: 'sitio',
      texto: s.nombre,
      detalle: s.comuna,
      ruta: `/sitios/${s.slug}`,
      icono: s.categoria?.icono ?? 'map-pin',
      puntaje: puntuar({ titulo: s.nombre, secundario: s.entradilla, termino, destacado: s.destacado }),
    })),
    ...enEventos.map((e) => ({
      tipo: 'evento',
      texto: e.titulo,
      detalle: formatoLargo(e.fecha),
      ruta: `/agenda/${e.slug}`,
      icono: 'calendar',
      puntaje: puntuar({ titulo: e.titulo, secundario: '', termino }),
    })),
    ...enRecorridos.map((r) => ({
      tipo: 'recorrido',
      texto: r.nombre,
      detalle: `${r._count.paradas} paradas`,
      ruta: `/recorridos/${r.slug}`,
      icono: 'route',
      puntaje: puntuar({ titulo: r.nombre, secundario: '', termino }),
    })),
    ...enCategorias.map((c) => ({
      tipo: 'categoria',
      texto: c.nombre,
      detalle: 'Ver todos',
      ruta: `/sitios?categoria=${c.slug}`,
      icono: c.icono ?? 'tag',
      puntaje: puntuar({ titulo: c.nombre, secundario: '', termino }),
    })),
    ...enComunas.map((c) => ({
      tipo: 'comuna',
      texto: c.comuna,
      detalle: `${c._count._all} sitios`,
      ruta: `/sitios?comuna=${encodeURIComponent(c.comuna)}`,
      icono: 'map',
      puntaje: puntuar({ titulo: c.comuna, secundario: '', termino }),
    })),
  ]

  const datos = candidatos
    .filter((c) => c.puntaje > 0)
    .sort((a, b) => b.puntaje - a.puntaje || a.texto.localeCompare(b.texto, 'es'))
    .slice(0, limite)
    .map(({ puntaje, ...sugerencia }) => ({
      ...sugerencia,
      partes: resaltar(sugerencia.texto, termino),
    }))

  return { termino, datos }
}

/**
 * Parte un texto en fragmentos marcando el que coincide.
 * «Parque Ditaires» + «dita» → [{texto:'Parque ', coincide:false},
 *                               {texto:'Dita', coincide:true},
 *                               {texto:'ires', coincide:false}]
 */
export function resaltar(texto, termino) {
  const original = String(texto ?? '')
  const posicion = normalizar(original).indexOf(normalizar(termino))
  if (posicion === -1 || !termino) return [{ texto: original, coincide: false }]

  const partes = []
  if (posicion > 0) partes.push({ texto: original.slice(0, posicion), coincide: false })
  partes.push({ texto: original.slice(posicion, posicion + termino.length), coincide: true })
  const resto = original.slice(posicion + termino.length)
  if (resto) partes.push({ texto: resto, coincide: false })

  return partes
}

/** «Lo más buscado»: términos reales de los últimos treinta días. */
export async function populares(dias = 30, limite = 8) {
  const terminos = await analitica.terminosPopulares(dias, limite)
  return {
    datos: terminos.map((t) => ({ termino: t.termino, total: t.total, ruta: `/buscar?q=${encodeURIComponent(t.termino)}` })),
    periodoDias: dias,
  }
}

/**
 * Sugerencias para una búsqueda sin resultados.
 *
 * Se ofrece lo que sí existe —los términos que otros buscaron con éxito— en
 * lugar de un «no encontramos nada» sin salida.
 */
async function relacionadas(termino) {
  const populares = await analitica.terminosPopulares(90, 6)
  return populares
    .filter((p) => normalizar(p.termino) !== normalizar(termino))
    .slice(0, 5)
    .map((p) => ({ termino: p.termino, ruta: `/buscar?q=${encodeURIComponent(p.termino)}` }))
}
