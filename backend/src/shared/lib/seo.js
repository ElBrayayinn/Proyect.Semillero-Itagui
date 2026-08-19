/**
 * SEO servido por la API.
 *
 * El frontend no inventa metadatos: cada ficha viaja con su bloque `seo` ya
 * resuelto —titulo, descripcion, canonica, Open Graph, hreflang y JSON-LD—
 * porque quien conoce el dato es quien lo tiene en la base. Asi el buscador de
 * Google, el previo de WhatsApp y la pestana del navegador cuentan siempre lo
 * mismo, y cambiar un horario en el panel cambia tambien lo que ve Google.
 *
 * El vocabulario de schema.org va en ingles: es un formato que leen las
 * maquinas, no un texto para el ciudadano.
 */

import config from '../../config/index.js'

const IDIOMAS = { ES: 'es-CO', EN: 'en' }

/** Dias de la semana de schema.org, indexados como Date#getDay. */
const DIAS_SCHEMA = [
  'https://schema.org/Sunday',
  'https://schema.org/Monday',
  'https://schema.org/Tuesday',
  'https://schema.org/Wednesday',
  'https://schema.org/Thursday',
  'https://schema.org/Friday',
  'https://schema.org/Saturday',
]

/** URL absoluta del portal para una ruta interna. */
export const canonica = (ruta = '/') =>
  `${config.urlPortal}${ruta.startsWith('/') ? ruta : `/${ruta}`}`

/** Recorta respetando palabras: los buscadores cortan feo, nosotros no. */
export function recortar(texto, maximo) {
  const limpio = String(texto ?? '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  if (limpio.length <= maximo) return limpio
  const corte = limpio.slice(0, maximo - 1)
  return `${corte.slice(0, corte.lastIndexOf(' ')) || corte}…`
}

/**
 * Bloque de metadatos de una vista.
 *
 * @param {{titulo:string, descripcion:string, ruta:string, imagen?:string|null,
 *          tipo?:string, publicadoEl?:Date|null, actualizadoEl?:Date|null,
 *          traducida?:boolean}} datos
 */
export function meta({
  titulo,
  descripcion,
  ruta,
  imagen = null,
  tipo = 'website',
  publicadoEl = null,
  actualizadoEl = null,
  traducida = false,
}) {
  const url = canonica(ruta)
  /// El titulo de la pestana lleva la marca; el de Open Graph no la repite.
  const tituloCorto = recortar(titulo, 70)

  const alternativas = [{ idioma: IDIOMAS.ES, url }]
  if (traducida) alternativas.push({ idioma: IDIOMAS.EN, url: canonica(`/en${ruta}`) })
  alternativas.push({ idioma: 'x-default', url })

  return {
    titulo: `${tituloCorto} · Turismo Itagüí`,
    descripcion: recortar(descripcion, 180),
    canonica: url,
    idioma: IDIOMAS.ES,
    hreflang: alternativas,
    og: {
      tipo,
      titulo: tituloCorto,
      descripcion: recortar(descripcion, 180),
      url,
      imagen,
      sitio: 'Turismo Itagüí',
      localidad: 'es_CO',
    },
    twitter: {
      tarjeta: imagen ? 'summary_large_image' : 'summary',
      titulo: tituloCorto,
      descripcion: recortar(descripcion, 180),
      imagen,
    },
    publicadoEl: publicadoEl?.toISOString() ?? null,
    actualizadoEl: actualizadoEl?.toISOString() ?? null,
  }
}

/** Migas de pan en JSON-LD. Máximo cuatro niveles, como pide el diseño. */
export function migas(items) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.slice(0, 4).map((item, indice) => ({
      '@type': 'ListItem',
      position: indice + 1,
      name: item.texto,
      item: item.ruta ? canonica(item.ruta) : undefined,
    })),
  }
}

/** Horarios del sitio en el vocabulario de schema.org. */
function horariosSchema(horarios) {
  if (!Array.isArray(horarios)) return undefined
  const abiertos = horarios.filter((h) => !h.cerrado && h.abre && h.cierra)
  if (!abiertos.length) return undefined

  return abiertos.map((h) => ({
    '@type': 'OpeningHoursSpecification',
    dayOfWeek: DIAS_SCHEMA[Number(h.dia)],
    opens: h.abre,
    closes: h.cierra,
  }))
}

/**
 * Ficha de sitio como `TouristAttraction`. Es el tipo que Google usa para
 * mostrar horario, calificacion y mapa en el resultado.
 */
export function jsonLdSitio(sitio, { imagen, categoria }) {
  const datos = {
    '@context': 'https://schema.org',
    '@type': 'TouristAttraction',
    name: sitio.nombre,
    description: recortar(sitio.entradilla, 300),
    url: canonica(`/sitios/${sitio.slug}`),
    image: imagen ?? undefined,
    isAccessibleForFree: Boolean(sitio.entradaLibre),
    publicAccess: true,
    touristType: categoria ?? undefined,
    address: {
      '@type': 'PostalAddress',
      streetAddress: sitio.direccion ?? undefined,
      addressLocality: 'Itagüí',
      addressRegion: 'Antioquia',
      addressCountry: 'CO',
    },
    telephone: sitio.telefono ?? undefined,
    email: sitio.correo ?? undefined,
    sameAs: sitio.sitioWeb ? [sitio.sitioWeb] : undefined,
    openingHoursSpecification: horariosSchema(sitio.horarios),
  }

  if (sitio.latitud != null && sitio.longitud != null) {
    datos.geo = {
      '@type': 'GeoCoordinates',
      latitude: Number(sitio.latitud),
      longitude: Number(sitio.longitud),
    }
  }

  // Solo se declara calificacion si hay resenas de verdad: un agregado con
  // cero votos es motivo de penalizacion, no de estrellas.
  if (sitio.totalResenas > 0) {
    datos.aggregateRating = {
      '@type': 'AggregateRating',
      ratingValue: Number(sitio.calificacionPromedio),
      reviewCount: sitio.totalResenas,
      bestRating: 5,
      worstRating: 1,
    }
  }

  return limpiar(datos)
}

/** Evento de la agenda como `Event`. */
export function jsonLdEvento(evento, { imagen, lugar }) {
  const inicio = evento.fecha
  const fin =
    evento.duracionMinutos && inicio
      ? new Date(inicio.getTime() + evento.duracionMinutos * 60000)
      : null

  return limpiar({
    '@context': 'https://schema.org',
    '@type': 'Event',
    name: evento.titulo,
    description: recortar(evento.descripcion ?? evento.titulo, 300),
    url: canonica(`/agenda/${evento.slug}`),
    image: imagen ?? undefined,
    startDate: inicio?.toISOString(),
    endDate: fin?.toISOString(),
    eventStatus:
      evento.estado === 'CANCELADO'
        ? 'https://schema.org/EventCancelled'
        : 'https://schema.org/EventScheduled',
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    organizer: evento.organizador
      ? { '@type': 'Organization', name: evento.organizador }
      : undefined,
    location: lugar
      ? {
          '@type': 'Place',
          name: lugar.nombre,
          address: {
            '@type': 'PostalAddress',
            streetAddress: lugar.direccion ?? undefined,
            addressLocality: 'Itagüí',
            addressRegion: 'Antioquia',
            addressCountry: 'CO',
          },
          geo:
            lugar.latitud != null
              ? {
                  '@type': 'GeoCoordinates',
                  latitude: Number(lugar.latitud),
                  longitude: Number(lugar.longitud),
                }
              : undefined,
        }
      : undefined,
    offers: {
      '@type': 'Offer',
      price: evento.entradaLibre ? 0 : Number(evento.costo ?? 0),
      priceCurrency: 'COP',
      availability: 'https://schema.org/InStock',
      url: evento.urlInscripcion ?? canonica(`/agenda/${evento.slug}`),
    },
  })
}

/** Recorrido curado como `TouristTrip`, con sus paradas como itinerario. */
export function jsonLdRecorrido(recorrido, paradas, { imagen }) {
  return limpiar({
    '@context': 'https://schema.org',
    '@type': 'TouristTrip',
    name: recorrido.nombre,
    description: recortar(recorrido.descripcion ?? recorrido.nombre, 300),
    url: canonica(`/recorridos/${recorrido.slug}`),
    image: imagen ?? undefined,
    touristType: recorrido.tipo,
    itinerary: {
      '@type': 'ItemList',
      numberOfItems: paradas.length,
      itemListElement: paradas.map((parada, indice) => ({
        '@type': 'ListItem',
        position: indice + 1,
        item: {
          '@type': 'TouristAttraction',
          name: parada.nombre,
          url: canonica(`/sitios/${parada.slug}`),
        },
      })),
    },
  })
}

/** Quita las claves vacias: un JSON-LD con nulos es un JSON-LD con errores. */
function limpiar(objeto) {
  if (Array.isArray(objeto)) return objeto.map(limpiar)
  if (objeto === null || typeof objeto !== 'object') return objeto

  return Object.fromEntries(
    Object.entries(objeto)
      .filter(([, valor]) => valor !== undefined && valor !== null)
      .map(([clave, valor]) => [clave, limpiar(valor)]),
  )
}

export { limpiar as limpiarJsonLd }
