/**
 * Inventario turistico: lo que ve el visitante.
 *
 * Dos reglas del diseno gobiernan este archivo:
 *
 *  · **La tarjeta muestra lo puntual; la ficha muestra todo.** El listado
 *    devuelve nombre, entradilla, foto, categoria, comuna, calificacion y
 *    estado de apertura. La descripcion larga, la galeria, los horarios
 *    completos, el contacto, las tarifas y los servicios solo salen por el
 *    endpoint de detalle.
 *  · **`abiertoAhora` se calcula en el servidor**, contra la hora de
 *    `America/Bogota`, y se entrega resuelto con su hora de cierre o de
 *    proxima apertura. El frontend no calcula nada, y si la Secretaria apaga
 *    la bandera `mostrarAbiertoAhora`, deja de viajar.
 */

import { ErrorNoEncontrado } from '../../shared/errors/index.js'
import { estadoApertura, horarioLegible } from '../../shared/utils/horarios.js'
import { paginacionDe, listado, aNumero } from '../../shared/utils/respuestas.js'
import {
  distanciaMetros,
  distanciaTexto,
  duracionTexto,
  minutosCaminando,
  puntoDe,
  recuadro,
} from '../../shared/utils/distancias.js'
import { meta, migas, jsonLdSitio } from '../../shared/lib/seo.js'
import { inicioDeHoy } from '../../shared/utils/fechas.js'
import { bandera, leer } from '../configuracion/configuracion.service.js'
import { serviciosLegibles } from './sitios.servicios.js'
import * as repositorio from './sitios.repository.js'

/** Foto en la forma que consume el componente de imagen del frontend. */
const aImagen = (media) =>
  media
    ? {
        url: media.url,
        miniatura: media.urlMiniatura ?? media.url,
        alt: media.textoAlternativo ?? null,
        credito: media.credito ?? null,
      }
    : null

/**
 * Datos de categoria que la tarjeta si muestra: el precio de una habitacion y
 * el tipo de cocina son justamente lo que se compara en «dormir y comer».
 */
const resumenAtributos = (atributos = {}) => ({
  precioDesde: atributos.precioDesde ?? null,
  rangoPrecio: atributos.rangoPrecio ?? null,
  tipoCocina: atributos.tipoCocina ?? null,
  domicilios: atributos.domicilios ?? null,
  rnt: atributos.rnt ?? null,
})

/**
 * Tarjeta del mosaico.
 * @param {object} sitio
 * @param {{apertura:boolean, atributos:boolean}} opciones
 */
export function aTarjeta(sitio, { apertura = true, atributos = false } = {}) {
  return {
    id: sitio.id,
    slug: sitio.slug,
    nombre: sitio.nombre,
    entradilla: sitio.entradilla,
    comuna: sitio.comuna,
    destacado: sitio.destacado,
    entradaLibre: sitio.entradaLibre,
    calificacion: aNumero(sitio.calificacionPromedio),
    totalResenas: sitio.totalResenas,
    categoria: sitio.categoria,
    imagen: aImagen(sitio.imagenPortada),
    accesible: Boolean(sitio.servicios?.accesibleEnSilla),
    /// Null cuando la bandera esta apagada: el frontend omite la pildora.
    apertura: apertura ? estadoApertura(sitio.horarios) : null,
    ...(atributos ? { atributos: resumenAtributos(sitio.atributos ?? {}) } : {}),
  }
}

/** Ficha completa, con todo lo que la vista de detalle necesita de una vez. */
function aFicha(sitio, { apertura, recorridos, eventos }) {
  const traducida = sitio.traducciones?.length > 0

  return {
    id: sitio.id,
    slug: sitio.slug,
    nombre: sitio.nombre,
    entradilla: sitio.entradilla,
    descripcionLarga: sitio.descripcionLarga,
    categoria: sitio.categoria,
    comuna: sitio.comuna,
    direccion: sitio.direccion,
    ubicacion: puntoDe(sitio),
    duracionSugerida: sitio.duracionSugerida,
    duracionSugeridaTexto: duracionTexto(sitio.duracionSugerida),

    contacto: {
      telefono: sitio.telefono,
      correo: sitio.correo,
      sitioWeb: sitio.sitioWeb,
      redes: sitio.redes ?? null,
    },

    horarios: horarioLegible(sitio.horarios),
    apertura: apertura ? estadoApertura(sitio.horarios) : null,
    tarifas: sitio.tarifas ?? [],
    entradaLibre: sitio.entradaLibre,
    servicios: sitio.servicios ?? {},
    /// Las mismas banderas, ya con texto e icono para pintar la tira.
    serviciosTexto: serviciosLegibles(sitio.servicios, {
      duracionSugeridaTexto: duracionTexto(sitio.duracionSugerida),
    }),
    atributos: sitio.atributos ?? {},

    imagen: aImagen(sitio.imagenPortada),
    galeria: sitio.galeria.map((g) => aImagen(g.media)),

    calificacion: aNumero(sitio.calificacionPromedio),
    totalResenas: sitio.totalResenas,
    destacado: sitio.destacado,

    recorridos: recorridos.map((p) => ({
      slug: p.recorrido.slug,
      nombre: p.recorrido.nombre,
      tipo: p.recorrido.tipo,
      dificultad: p.recorrido.dificultad,
      duracionTexto: duracionTexto(p.recorrido.duracionDeclaradaMinutos),
      paradaNumero: p.orden,
    })),

    proximosEventos: eventos.map((e) => ({
      slug: e.slug,
      titulo: e.titulo,
      fecha: e.fecha,
      horaInicio: e.horaInicio,
      categoria: e.categoriaEvento,
      entradaLibre: e.entradaLibre,
      cancelado: e.estado === 'CANCELADO',
    })),

    actualizadoEl: sitio.fechaActualizacion,
    disponibleEnIngles: traducida,

    seo: {
      ...meta({
        titulo: sitio.seoTitulo || sitio.nombre,
        descripcion: sitio.seoDescripcion || sitio.entradilla,
        ruta: `/sitios/${sitio.slug}`,
        imagen: sitio.imagenPortada?.url ?? null,
        tipo: 'place',
        actualizadoEl: sitio.fechaActualizacion,
        traducida,
      }),
      jsonLd: [
        jsonLdSitio(sitio, {
          imagen: sitio.imagenPortada?.url ?? null,
          categoria: sitio.categoria?.nombre,
        }),
        migas([
          { texto: 'Inicio', ruta: '/' },
          { texto: 'Sitios de interés', ruta: '/sitios' },
          { texto: sitio.categoria.nombre, ruta: `/sitios?categoria=${sitio.categoria.slug}` },
          { texto: sitio.nombre },
        ]),
      ],
    },
  }
}

/** ¿Viaja el estado de apertura? Lo decide la configuración del panel. */
const mostrarApertura = () => bandera('mostrarAbiertoAhora', true)

/**
 * Listado del explorador de sitios.
 * @param {object} consulta Filtros ya validados.
 */
export async function listar(consulta) {
  const paginacion = paginacionDe(consulta)
  const apertura = await mostrarApertura()

  const { filas, total } = await repositorio.listar(
    {
      categoria: consulta.categoria,
      comuna: consulta.comuna,
      texto: consulta.q,
      destacado: consulta.destacado,
      accesible: consulta.accesible,
    },
    paginacion,
  )

  return listado(
    filas.map((s) => aTarjeta(s, { apertura })),
    paginacion,
    total,
  )
}

/**
 * Resuelve un slug al sitio publicado, o lanza 404. Lo usan los modulos que
 * cuelgan de una ficha —resenas, rutas— sin tener que conocer el inventario.
 */
export async function exigirIdPorSlug(slug) {
  const sitio = await repositorio.ubicacionPorSlug(slug)
  if (!sitio) throw new ErrorNoEncontrado('No encontramos ese sitio en el inventario')
  return sitio
}

/** Ficha completa. Registra la visita sin hacer esperar al visitante. */
export async function ficha(slug) {
  const sitio = await repositorio.porSlug(slug)
  if (!sitio) throw new ErrorNoEncontrado('No encontramos ese sitio en el inventario')

  const [apertura, recorridos, eventos] = await Promise.all([
    mostrarApertura(),
    repositorio.recorridosDelSitio(sitio.id),
    repositorio.eventosDelSitio(sitio.id, inicioDeHoy()),
  ])

  repositorio.sumarVisita(sitio.id).catch(() => {})

  return aFicha(sitio, { apertura, recorridos, eventos })
}

/**
 * Sitios cercanos a uno dado.
 *
 * La base acota por recuadro —que si usa indice— y aqui se calcula la
 * distancia real y se ordena. Con un inventario de veinticuatro sitios sobra,
 * y sigue sirviendo con varios cientos.
 */
export async function cercanos(slug, radioMetros = 1000) {
  const origen = await repositorio.ubicacionPorSlug(slug)
  if (!origen) throw new ErrorNoEncontrado('No encontramos ese sitio en el inventario')

  const punto = puntoDe(origen)
  if (!punto) return { datos: [], origen: { slug: origen.slug, nombre: origen.nombre } }

  const apertura = await mostrarApertura()
  const candidatos = await repositorio.enRecuadro(recuadro(punto, radioMetros), origen.id)

  const cerca = candidatos
    .map((sitio) => {
      const metros = distanciaMetros(punto, puntoDe(sitio))
      return { sitio, metros }
    })
    .filter(({ metros }) => metros != null && metros <= radioMetros)
    .sort((a, b) => a.metros - b.metros)
    .slice(0, 6)
    .map(({ sitio, metros }) => ({
      ...aTarjeta(sitio, { apertura }),
      distanciaMetros: metros,
      distanciaTexto: distanciaTexto(metros),
      minutosCaminando: minutosCaminando(metros),
    }))

  return {
    datos: cerca,
    origen: { slug: origen.slug, nombre: origen.nombre, ubicacion: punto },
    radioMetros,
  }
}

/**
 * Capa del mapa: lo mínimo para pintar los marcadores de una sola vez.
 *
 * Viaja junto con la capa base y el encuadre, que salen de la configuración:
 * la cartografía es la municipal del IGAC y cambiarla es cambiar una clave, no
 * tocar el frontend.
 */
export async function mapa() {
  const [filas, cartografia] = await Promise.all([
    repositorio.paraMapa(),
    leer('cartografia', null),
  ])

  return {
    cartografia,
    datos: filas.map((s) => ({
      id: s.id,
      slug: s.slug,
      nombre: s.nombre,
      lat: Number(s.latitud),
      lng: Number(s.longitud),
      comuna: s.comuna,
      entradaLibre: s.entradaLibre,
      categoria: s.categoria.slug,
      color: s.categoria.color,
      icono: s.categoria.icono,
    })),
  }
}

/** Comunas con sitios publicados, para armar el filtro sin datos quemados. */
export async function comunas() {
  return { datos: await repositorio.comunas() }
}

/** Vista «Dónde dormir»: sitios de alojamiento con sus filtros propios. */
export async function alojamiento(consulta) {
  const paginacion = paginacionDe(consulta)
  const apertura = await mostrarApertura()

  const { filas, total } = await repositorio.listar(
    {
      categoria: 'alojamiento',
      comuna: consulta.comuna,
      precioMax: consulta.precioMax,
      servicios: consulta.servicios,
      texto: consulta.q,
    },
    paginacion,
  )

  return listado(
    filas.map((s) => aTarjeta(s, { apertura, atributos: true })),
    paginacion,
    total,
  )
}

/** Vista «Dónde comer»: gastronomía con tipo de cocina y rango de precio. */
export async function gastronomia(consulta) {
  const paginacion = paginacionDe(consulta)
  const apertura = await mostrarApertura()

  const { filas, total } = await repositorio.listar(
    {
      categoria: 'gastronomia',
      comuna: consulta.comuna,
      tipoCocina: consulta.tipoCocina,
      rangoPrecio: consulta.rangoPrecio,
      texto: consulta.q,
    },
    paginacion,
  )

  return listado(
    filas.map((s) => aTarjeta(s, { apertura, atributos: true })),
    paginacion,
    total,
  )
}
