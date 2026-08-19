/**
 * Recorridos curados por la Secretaria.
 *
 * Dos cosas que este modulo resuelve y el frontend no debe repetir:
 *
 *  · **Accesible** no es una etiqueta suelta: un recorrido lo es si su tipo es
 *    ACCESIBLE o si todas sus paradas estan marcadas como accesibles en silla
 *    de ruedas. Decir que un recorrido es accesible cuando una de sus seis
 *    paradas no lo es no es un error de datos, es dejar a alguien tirado en
 *    mitad de la ruta.
 *  · **La discrepancia de duracion**: el equipo declara un tiempo y el sistema
 *    calcula otro con la distancia real mas las estancias. Si difieren en mas
 *    de cinco minutos, la ficha lo dice con ambos numeros.
 */

import { ErrorNoEncontrado } from '../../shared/errors/index.js'
import { aNumero } from '../../shared/utils/respuestas.js'
import { estadoApertura } from '../../shared/utils/horarios.js'
import {
  distanciaMetros,
  distanciaTexto,
  duracionTexto,
  minutosCaminando,
  puntoDe,
} from '../../shared/utils/distancias.js'
import { meta, migas, jsonLdRecorrido } from '../../shared/lib/seo.js'
import { bandera } from '../configuracion/configuracion.service.js'
import * as repositorio from './recorridos.repository.js'
import { tipoDeRecorrido, dificultadTexto } from '../../shared/lib/vocabulario.js'

/** Diferencia a partir de la cual la ficha advierte, en minutos. */
export const TOLERANCIA_DURACION = 5

const aImagen = (media) =>
  media
    ? { url: media.url, miniatura: media.urlMiniatura ?? media.url, alt: media.textoAlternativo ?? null }
    : null

/** ¿Todas las paradas son accesibles en silla de ruedas? */
const esAccesible = (recorrido) =>
  recorrido.tipo === 'ACCESIBLE' ||
  (recorrido.paradas?.length > 0 &&
    recorrido.paradas.every((p) => p.sitio?.servicios?.accesibleEnSilla === true))

function aTarjeta(recorrido) {
  const declarada = recorrido.duracionDeclaradaMinutos
  return {
    id: recorrido.id,
    slug: recorrido.slug,
    nombre: recorrido.nombre,
    resumen: recorrido.descripcion?.replace(/<[^>]+>/g, ' ').trim().slice(0, 180) ?? null,
    tipo: recorrido.tipo,
    tipoTexto: tipoDeRecorrido(recorrido.tipo),
    dificultad: recorrido.dificultad,
    dificultadTexto: dificultadTexto(recorrido.dificultad),
    duracionMinutos: declarada,
    duracionTexto: duracionTexto(declarada),
    distanciaMetros: recorrido.distanciaCalculadaMetros,
    distanciaTexto: distanciaTexto(recorrido.distanciaCalculadaMetros),
    totalParadas: recorrido._count?.paradas ?? recorrido.paradas?.length ?? 0,
    ofreceGuia: recorrido.ofreceGuia,
    destacado: recorrido.destacado,
    accesible: esAccesible(recorrido),
    imagen: aImagen(recorrido.imagenPortada),
  }
}

/**
 * Compara la duracion declarada con la calculada.
 * @returns {{declaradaMinutos:number|null, calculadaMinutos:number|null,
 *            caminataMinutos:number|null, enSitiosMinutos:number|null,
 *            discrepancia:boolean, aviso:string|null}}
 */
export function compararDuracion(recorrido, { caminataMinutos, enSitiosMinutos }) {
  const calculada =
    caminataMinutos != null && enSitiosMinutos != null ? caminataMinutos + enSitiosMinutos : null
  const declarada = recorrido.duracionDeclaradaMinutos

  const discrepancia =
    calculada != null && declarada != null && Math.abs(calculada - declarada) > TOLERANCIA_DURACION

  return {
    declaradaMinutos: declarada,
    calculadaMinutos: calculada,
    caminataMinutos,
    enSitiosMinutos,
    textoDeclarada: duracionTexto(declarada),
    textoCalculada: duracionTexto(calculada),
    discrepancia,
    aviso: discrepancia
      ? `El recorrido se anuncia en ${duracionTexto(declarada)}, pero sumando caminata y estancias da ${duracionTexto(calculada)}.`
      : null,
  }
}

/** Listado del explorador de recorridos. */
export async function listar(consulta = {}) {
  const filas = await repositorio.listar({
    tipo: consulta.tipo,
    dificultad: consulta.dificultad,
    destacado: consulta.destacado,
  })

  const tarjetas = filas.map(aTarjeta)
  const datos = consulta.accesible ? tarjetas.filter((r) => r.accesible) : tarjetas

  /// El listado es corto y no se pagina: la vista los muestra todos.
  return { datos, total: datos.length }
}

/** Ficha con las paradas ordenadas, sus tiempos y la ruta a pie estimada. */
export async function ficha(slug) {
  const recorrido = await repositorio.porSlug(slug)
  if (!recorrido) throw new ErrorNoEncontrado('No encontramos ese recorrido')

  const apertura = await bandera('mostrarAbiertoAhora', true)

  let caminataMinutos = 0
  let metrosTotales = 0
  let anterior = null

  const paradas = recorrido.paradas.map((parada) => {
    const sitio = parada.sitio
    const punto = puntoDe(sitio)
    const tramo = anterior && punto ? distanciaMetros(anterior, punto) : null

    if (tramo != null) {
      metrosTotales += tramo
      caminataMinutos += minutosCaminando(tramo) ?? 0
    }
    if (punto) anterior = punto

    return {
      orden: parada.orden,
      estanciaMinutos: parada.tiempoEstanciaMinutos,
      notas: parada.notas,
      /// Distancia desde la parada anterior, no desde el inicio.
      desdeAnterior: tramo == null ? null : { metros: tramo, texto: distanciaTexto(tramo), minutosCaminando: minutosCaminando(tramo) },
      sitio: {
        id: sitio.id,
        slug: sitio.slug,
        nombre: sitio.nombre,
        entradilla: sitio.entradilla,
        comuna: sitio.comuna,
        direccion: sitio.direccion,
        categoria: sitio.categoria,
        entradaLibre: sitio.entradaLibre,
        accesible: Boolean(sitio.servicios?.accesibleEnSilla),
        calificacion: aNumero(sitio.calificacionPromedio),
        totalResenas: sitio.totalResenas,
        ubicacion: punto,
        imagen: aImagen(sitio.imagenPortada),
        apertura: apertura ? estadoApertura(sitio.horarios) : null,
      },
    }
  })

  const enSitiosMinutos = paradas.reduce((suma, p) => suma + (p.estanciaMinutos ?? 0), 0)

  return {
    ...aTarjeta({ ...recorrido, _count: { paradas: paradas.length } }),
    descripcion: recorrido.descripcion,

    duracion: compararDuracion(recorrido, {
      caminataMinutos: recorrido.duracionCaminataMinutos ?? caminataMinutos,
      enSitiosMinutos: recorrido.tiempoEnSitiosMinutos ?? enSitiosMinutos,
    }),

    distancia: {
      metros: recorrido.distanciaCalculadaMetros ?? metrosTotales,
      texto: distanciaTexto(recorrido.distanciaCalculadaMetros ?? metrosTotales),
      /// En linea recta mientras ArcGIS no calcule la ruta real.
      aproximada: recorrido.distanciaCalculadaMetros == null,
    },

    guia: recorrido.ofreceGuia
      ? {
          disponible: true,
          dias: recorrido.guiaDias,
          hora: recorrido.guiaHora,
          cupoMaximo: recorrido.guiaCupoMaximo,
        }
      : { disponible: false },

    paradas,

    seo: {
      ...meta({
        titulo: recorrido.seoTitulo || recorrido.nombre,
        descripcion: recorrido.seoDescripcion || recorrido.descripcion || recorrido.nombre,
        ruta: `/recorridos/${recorrido.slug}`,
        imagen: recorrido.imagenPortada?.url ?? null,
        tipo: 'article',
        actualizadoEl: recorrido.fechaActualizacion,
      }),
      jsonLd: [
        jsonLdRecorrido(
          recorrido,
          paradas.map((p) => p.sitio),
          { imagen: recorrido.imagenPortada?.url ?? null },
        ),
        migas([
          { texto: 'Inicio', ruta: '/' },
          { texto: 'Recorridos', ruta: '/recorridos' },
          { texto: recorrido.nombre },
        ]),
      ],
    },
  }
}
