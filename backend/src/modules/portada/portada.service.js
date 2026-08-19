/**
 * Portada del portal.
 *
 * La portada es la vista con mas contenido escrito de todo el sitio —carrusel
 * de anuncios, presentacion de la ciudad, cuatro pasos, testimonios y
 * aliados— y por eso es donde mas facil resulta olvidarse de la regla §8.8 y
 * dejar el texto en el frontend. Aqui sale todo de la base:
 *
 *  · Los bloques editoriales, de `ContenidoPagina`, editables desde el panel.
 *  · Las cifras, **contadas en el momento**. Un «124 sitios registrados»
 *    escrito a mano se vuelve mentira el dia que se publica el 125.
 *  · Los testimonios, de las resenas que los moderadores ya aprobaron. Poner
 *    testimonios inventados en la portada oficial de una alcaldia no es una
 *    licencia de diseno.
 */

import { meta, canonica, recortar } from '../../shared/lib/seo.js'
import { leer } from '../configuracion/configuracion.service.js'
import * as repositorio from './portada.repository.js'

const TESTIMONIOS_VISIBLES = 5

/** Formato colombiano: «281 mil», no «281000». */
function comoCifra(numero) {
  if (numero >= 1_000_000) return `${(numero / 1_000_000).toFixed(1).replace('.', ',')} M`
  if (numero >= 1000) return `${Math.round(numero / 1000)} mil`
  return String(numero)
}

/**
 * Las cifras editoriales (habitantes, comunas) se guardan en el panel; las que
 * el portal puede contar se cuentan. Cada cifra declara `fuente` para que se
 * vea de un vistazo cuál es cuál.
 */
function armarCifras(declaradas, conteos) {
  const vivas = {
    sitios: { valor: comoCifra(conteos.sitios), texto: 'Sitios registrados' },
    eventos: { valor: comoCifra(conteos.eventos), texto: 'Eventos este año' },
    recorridos: { valor: comoCifra(conteos.recorridos), texto: 'Recorridos curados' },
  }

  return (declaradas ?? []).map((cifra) =>
    vivas[cifra.clave]
      ? { ...vivas[cifra.clave], clave: cifra.clave, fuente: 'portal' }
      : { valor: cifra.valor, texto: cifra.texto, clave: cifra.clave, fuente: 'panel' },
  )
}

const aTestimonio = (resena) => ({
  texto: `«${recortar(resena.comentario, 220)}»`,
  nombre: resena.nombreVisitante,
  calificacion: resena.calificacion,
  sitio: resena.sitio,
  fecha: resena.fechaCreacion,
})

/** Todo lo que la portada necesita, en una sola petición. */
export async function portada(idioma = 'ES') {
  const [filas, conteos, resenas, seoPorDefecto] = await Promise.all([
    repositorio.bloques(idioma),
    repositorio.conteos(),
    repositorio.testimonios(TESTIMONIOS_VISIBLES),
    leer('seo', {}),
  ])

  const bloques = Object.fromEntries(filas.map((f) => [f.bloque, f.datos]))

  return {
    anuncios: bloques.anuncios ?? [],
    presentacion: bloques.presentacion ?? null,
    cifras: armarCifras(bloques.cifras, conteos),
    pasos: bloques.pasos ?? [],
    aliados: bloques.aliados ?? [],
    testimonios: resenas.map(aTestimonio),
    valoracion: {
      /// Sin reseñas no hay promedio: mejor omitirlo que enseñar un «0 / 5».
      promedio: conteos.resenas ? Number(conteos.promedio.toFixed(1)) : null,
      total: conteos.resenas,
    },
    totales: { sitios: conteos.sitios, eventos: conteos.eventos, recorridos: conteos.recorridos },
    seo: {
      ...meta({
        titulo: seoPorDefecto.tituloPorDefecto ?? 'Turismo Itagüí',
        descripcion:
          seoPorDefecto.descripcionPorDefecto ??
          'Sitios de interés, recorridos, agenda cultural y planificador de visita del municipio de Itagüí.',
        ruta: '/',
        imagen: seoPorDefecto.imagenPorDefecto ?? null,
      }),
      jsonLd: [organizacion(seoPorDefecto), buscador()],
    },
  }
}

/**
 * El portal como organizacion turistica. Es lo que alimenta el panel de
 * conocimiento de Google al buscar «turismo Itagüí».
 */
function organizacion(seo) {
  return {
    '@context': 'https://schema.org',
    '@type': 'TouristInformationCenter',
    name: 'Turismo Itagüí',
    description: seo.descripcionPorDefecto ?? undefined,
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Itagüí',
      addressRegion: 'Antioquia',
      addressCountry: 'CO',
    },
  }
}

/** Caja de busqueda del portal dentro del resultado de Google. */
function buscador() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'Turismo Itagüí',
    potentialAction: {
      '@type': 'SearchAction',
      target: { '@type': 'EntryPoint', urlTemplate: `${canonica('/buscar')}?q={consulta}` },
      'query-input': 'required name=consulta',
    },
  }
}
