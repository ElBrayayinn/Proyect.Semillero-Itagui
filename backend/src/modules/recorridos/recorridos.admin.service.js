/**
 * Editor de recorridos.
 *
 * Dos cosas propias de este dominio:
 *
 *  · **El orden de las paradas es el recorrido.** Se guarda siempre la lista
 *    completa y se renumera de 1 en adelante, para que el arrastre del panel no
 *    pueda dejar huecos ni ordenes repetidos.
 *  · **La duracion se calcula, no se cree.** El editor declara cuanto dura; el
 *    sistema suma caminata y estancias y avisa si difieren en mas de cinco
 *    minutos. Mientras ArcGIS no este conectado la caminata va en linea recta
 *    y se marca como aproximada.
 */

import { ErrorNoEncontrado, ErrorReglaDeNegocio } from '../../shared/errors/index.js'
import { paginacionDe, listado } from '../../shared/utils/respuestas.js'
import { exigir } from '../../shared/lib/permisos.js'
import { registrarDesde, calcularCambios } from '../../shared/lib/auditoria.js'
import { slugUnico, aSlug } from '../../shared/lib/slug.js'
import {
  distanciaMetros,
  distanciaTexto,
  duracionTexto,
  minutosCaminando,
  puntoDe,
} from '../../shared/utils/distancias.js'
import prisma from '../../shared/lib/prisma.js'
import { invalidar as invalidarSitemap } from '../seo/seo.service.js'
import * as repositorio from './recorridos.admin.repository.js'
import { compararDuracion } from './recorridos.service.js'

/** Paradas mínimas para que la ficha tenga sentido. */
export const PARADAS_MINIMAS = 2

function aFila(recorrido) {
  return {
    id: recorrido.id,
    slug: recorrido.slug,
    nombre: recorrido.nombre,
    tipo: recorrido.tipo,
    dificultad: recorrido.dificultad,
    estado: recorrido.estado,
    destacado: recorrido.destacado,
    ofreceGuia: recorrido.ofreceGuia,
    totalParadas: recorrido._count?.paradas ?? recorrido.paradas?.length ?? 0,
    duracionDeclaradaMinutos: recorrido.duracionDeclaradaMinutos,
    duracionCalculadaMinutos: recorrido.duracionCalculadaMinutos,
    distanciaCalculadaMetros: recorrido.distanciaCalculadaMetros,
    actualizadoEl: recorrido.fechaActualizacion,
    imagen: recorrido.imagenPortada
      ? {
          url: recorrido.imagenPortada.url,
          miniatura: recorrido.imagenPortada.urlMiniatura ?? recorrido.imagenPortada.url,
          alt: recorrido.imagenPortada.textoAlternativo,
        }
      : null,
  }
}

function aFicha(recorrido) {
  return {
    ...aFila(recorrido),
    descripcion: recorrido.descripcion,
    imagenPortadaId: recorrido.imagenPortadaId,
    guiaDias: recorrido.guiaDias,
    guiaHora: recorrido.guiaHora,
    guiaCupoMaximo: recorrido.guiaCupoMaximo,
    seoTitulo: recorrido.seoTitulo,
    seoDescripcion: recorrido.seoDescripcion,
    paradas: recorrido.paradas.map((parada) => ({
      id: parada.id,
      orden: parada.orden,
      tiempoEstanciaMinutos: parada.tiempoEstanciaMinutos,
      notas: parada.notas,
      sitio: {
        id: parada.sitio.id,
        slug: parada.sitio.slug,
        nombre: parada.sitio.nombre,
        estado: parada.sitio.estado,
        comuna: parada.sitio.comuna,
        direccion: parada.sitio.direccion,
        ubicacion: puntoDe(parada.sitio),
        accesible: Boolean(parada.sitio.servicios?.accesibleEnSilla),
        imagen: parada.sitio.imagenPortada
          ? {
              url: parada.sitio.imagenPortada.url,
              miniatura: parada.sitio.imagenPortada.urlMiniatura ?? parada.sitio.imagenPortada.url,
            }
          : null,
      },
    })),
    calculo: calcular(recorrido),
  }
}

/**
 * Recalcula distancia y tiempos a partir de las paradas.
 *
 * Devuelve tambien los tramos para que el panel pueda senalar cual es el salto
 * largo del recorrido, que suele ser el error de orden.
 */
export function calcular(recorrido) {
  let metros = 0
  let caminata = 0
  let anterior = null
  let sinUbicacion = 0
  const tramos = []

  for (const parada of recorrido.paradas ?? []) {
    const punto = puntoDe(parada.sitio)
    if (!punto) {
      sinUbicacion += 1
      continue
    }

    if (anterior) {
      const distancia = distanciaMetros(anterior, punto)
      const minutos = minutosCaminando(distancia) ?? 0
      metros += distancia
      caminata += minutos
      tramos.push({
        desde: tramos.length + 1,
        hasta: tramos.length + 2,
        metros: distancia,
        texto: distanciaTexto(distancia),
        minutosCaminando: minutos,
        /// Más de 800 m a pie entre paradas es donde el visitante se cansa.
        largo: distancia > 800,
      })
    }
    anterior = punto
  }

  const enSitios = (recorrido.paradas ?? []).reduce(
    (suma, parada) => suma + (parada.tiempoEstanciaMinutos ?? 0),
    0,
  )

  return {
    distanciaMetros: metros,
    distanciaTexto: distanciaTexto(metros),
    /// En línea recta mientras ArcGIS no calcule la ruta real.
    aproximada: true,
    caminataMinutos: caminata,
    enSitiosMinutos: enSitios,
    totalMinutos: caminata + enSitios,
    totalTexto: duracionTexto(caminata + enSitios),
    tramos,
    paradasSinUbicacion: sinUbicacion,
    ...compararDuracion(recorrido, { caminataMinutos: caminata, enSitiosMinutos: enSitios }),
  }
}

/** Lo que se guarda en la ficha a partir del cálculo. */
const aColumnas = (calculo) => ({
  distanciaCalculadaMetros: Math.round(calculo.distanciaMetros),
  duracionCaminataMinutos: calculo.caminataMinutos,
  tiempoEnSitiosMinutos: calculo.enSitiosMinutos,
  duracionCalculadaMinutos: calculo.totalMinutos,
})

export async function listar(usuario, consulta) {
  exigir(usuario, 'panel.ver')
  const paginacion = paginacionDe(consulta)

  const { filas, total } = await repositorio.listar(
    {
      estado: consulta.estado,
      tipo: consulta.tipo,
      dificultad: consulta.dificultad,
      destacado: consulta.destacado,
      texto: consulta.q,
    },
    paginacion,
  )

  const respuesta = listado(filas.map(aFila), paginacion, total)
  const estados = await repositorio.contarPorEstado()
  respuesta.conteos = Object.fromEntries(estados.map((e) => [e.estado, e._count.estado]))
  return respuesta
}

async function exigirRecorrido(id) {
  const recorrido = await repositorio.porId(id)
  if (!recorrido) throw new ErrorNoEncontrado('No encontramos ese recorrido')
  return recorrido
}

export async function detalle(usuario, id) {
  exigir(usuario, 'panel.ver')
  return aFicha(await exigirRecorrido(id))
}

/**
 * Comprueba que las paradas existen y no se repiten.
 *
 * Una parada repetida no es un error de base de datos —los ids son distintos—
 * pero si un recorrido que manda al visitante dos veces al mismo lugar.
 */
async function exigirParadas(paradas) {
  if (!paradas?.length) return

  const ids = paradas.map((p) => p.sitioId)
  const repetido = ids.find((id, indice) => ids.indexOf(id) !== indice)
  if (repetido) {
    throw new ErrorReglaDeNegocio('Hay un sitio repetido entre las paradas', {
      paradas: 'Sitio repetido',
    })
  }

  const sitios = await repositorio.sitiosPorId(ids)
  const conocidos = new Set(sitios.map((s) => s.id))
  const desconocido = ids.find((id) => !conocidos.has(id))
  if (desconocido) throw new ErrorNoEncontrado(`El sitio ${desconocido} no existe`)

  return sitios
}

/** Guarda y deja el cálculo al día en la misma operación. */
async function guardarYCalcular({ id, datos, paradas }) {
  const guardado = await repositorio.guardar({ id, datos, paradas })
  if (!paradas) return guardado
  return repositorio.guardarCalculo(guardado.id, aColumnas(calcular(guardado)))
}

export async function crear(usuario, datos, req) {
  exigir(usuario, 'recorridos.escribir')
  await exigirParadas(datos.paradas)

  const { slug, paradas, ...campos } = datos
  const recorrido = await guardarYCalcular({
    datos: {
      ...campos,
      slug: await slugUnico(prisma.recorrido, slug ? aSlug(slug) : datos.nombre),
      estado: 'BORRADOR',
    },
    paradas,
  })

  await registrarDesde(req, {
    accion: 'crear',
    entidad: 'recorrido',
    entidadId: recorrido.id,
    cambios: { despues: { nombre: recorrido.nombre, paradas: recorrido.paradas.length } },
  })

  return aFicha(recorrido)
}

export async function actualizar(usuario, id, datos, req) {
  exigir(usuario, 'recorridos.escribir')
  const antes = await exigirRecorrido(id)
  await exigirParadas(datos.paradas)

  const { slug, paradas, ...campos } = datos
  const nuevoSlug = slug ? await slugUnico(prisma.recorrido, aSlug(slug), id) : undefined

  const recorrido = await guardarYCalcular({
    id,
    datos: { ...campos, ...(nuevoSlug ? { slug: nuevoSlug } : {}) },
    paradas,
  })

  await registrarDesde(req, {
    accion: 'actualizar',
    entidad: 'recorrido',
    entidadId: id,
    cambios: calcularCambios(aFila(antes), aFila(recorrido)),
  })

  return aFicha(recorrido)
}

/** Reordenamiento por arrastre de las paradas. */
export async function guardarParadas(usuario, id, paradas, req) {
  exigir(usuario, 'recorridos.escribir')
  const antes = await exigirRecorrido(id)
  await exigirParadas(paradas)

  const recorrido = await guardarYCalcular({ id, datos: {}, paradas })

  await registrarDesde(req, {
    accion: 'reordenar-paradas',
    entidad: 'recorrido',
    entidadId: id,
    cambios: {
      antes: { paradas: antes.paradas.map((p) => p.sitio.id) },
      despues: { paradas: recorrido.paradas.map((p) => p.sitio.id) },
    },
  })

  return { ...aFicha(recorrido), mensaje: 'Orden de las paradas guardado' }
}

/** Distancia y tiempo reales frente a lo declarado. */
export async function calculo(usuario, id) {
  exigir(usuario, 'panel.ver')
  const recorrido = await exigirRecorrido(id)

  return {
    recorrido: { id: recorrido.id, slug: recorrido.slug, nombre: recorrido.nombre },
    ...calcular(recorrido),
  }
}

const MENSAJES = {
  PUBLICADO: 'El recorrido ya está publicado en el portal',
  BORRADOR: 'El recorrido volvió a borrador y dejó de verse',
  EN_REVISION: 'El recorrido quedó en revisión',
  ARCHIVADO: 'El recorrido quedó archivado',
}

export async function cambiarEstado(usuario, id, { estado }, req) {
  exigir(usuario, 'recorridos.publicar')
  const recorrido = await exigirRecorrido(id)

  if (estado === recorrido.estado) {
    return { ...aFila(recorrido), mensaje: `El recorrido ya estaba en ${estado.toLowerCase()}` }
  }

  if (estado === 'PUBLICADO') {
    if (recorrido.paradas.length < PARADAS_MINIMAS) {
      throw new ErrorReglaDeNegocio(
        `Un recorrido necesita al menos ${PARADAS_MINIMAS} paradas para publicarse`,
        { paradas: `Tiene ${recorrido.paradas.length}` },
        'RECORRIDO_INCOMPLETO',
      )
    }
    const noPublicadas = recorrido.paradas.filter((p) => p.sitio.estado !== 'PUBLICADO')
    if (noPublicadas.length) {
      throw new ErrorReglaDeNegocio(
        `El recorrido pasa por fichas que no están publicadas: ${noPublicadas.map((p) => p.sitio.nombre).join(', ')}`,
        null,
        'PARADAS_NO_PUBLICADAS',
      )
    }
  }

  const actualizado = await repositorio.cambiarEstado(id, estado)
  invalidarSitemap()

  await registrarDesde(req, {
    accion: estado === 'PUBLICADO' ? 'publicar' : 'cambiar-estado',
    entidad: 'recorrido',
    entidadId: id,
    cambios: { antes: { estado: recorrido.estado }, despues: { estado } },
  })

  return { ...aFila(actualizado), mensaje: MENSAJES[estado] }
}

export async function eliminar(usuario, id, req) {
  exigir(usuario, 'recorridos.publicar')
  const recorrido = await exigirRecorrido(id)

  if (recorrido.estado === 'PUBLICADO') {
    throw new ErrorReglaDeNegocio(
      'Un recorrido publicado no se elimina: archívalo para que deje de verse sin romper los enlaces',
      null,
      'RECORRIDO_PUBLICADO',
    )
  }

  await repositorio.eliminar(id)
  await registrarDesde(req, {
    accion: 'eliminar',
    entidad: 'recorrido',
    entidadId: id,
    cambios: { antes: { nombre: recorrido.nombre, slug: recorrido.slug } },
  })

  return { eliminado: true, mensaje: `Se eliminó el recorrido «${recorrido.nombre}»` }
}
