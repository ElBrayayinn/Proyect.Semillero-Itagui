/**
 * Agenda municipal.
 *
 * La vista de agenda es un calendario, asi que el listado por mes devuelve
 * ademas las marcas de los dias con actividad: sin eso, el frontend tendria
 * que pedir el mes entero solo para saber que dias pintar con punto.
 */

import { ErrorNoEncontrado } from '../../shared/errors/index.js'
import { paginacionDe, listado, aNumero } from '../../shared/utils/respuestas.js'
import {
  fechaLocalISO,
  partesLocales,
  desdeHoraLocal,
  formatoLargo,
  formatoHora,
  inicioDeHoy,
} from '../../shared/utils/fechas.js'
import { duracionTexto } from '../../shared/utils/distancias.js'
import { meta, migas, jsonLdEvento } from '../../shared/lib/seo.js'
import * as repositorio from './eventos.repository.js'
import { categoriaDeEvento } from '../../shared/lib/vocabulario.js'
import { generarIcs } from './eventos.ics.js'

const MESES = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
]

const aImagen = (media) =>
  media
    ? { url: media.url, miniatura: media.urlMiniatura ?? media.url, alt: media.textoAlternativo ?? null }
    : null

/** Lugar del evento: el sitio registrado manda sobre el texto libre. */
const lugarDe = (evento) =>
  evento.sitio
    ? {
        slug: evento.sitio.slug,
        nombre: evento.sitio.nombre,
        comuna: evento.sitio.comuna ?? null,
        direccion: evento.sitio.direccion ?? null,
      }
    : { slug: null, nombre: evento.lugarTexto ?? 'Por confirmar', comuna: null, direccion: evento.direccionTexto ?? null }

/** Tarjeta de la agenda. */
export function aTarjeta(evento) {
  return {
    id: evento.id,
    slug: evento.slug,
    titulo: evento.titulo,
    fecha: evento.fecha,
    fechaISO: fechaLocalISO(evento.fecha),
    fechaTexto: formatoLargo(evento.fecha),
    horaInicio: evento.horaInicio,
    horaTexto: evento.todoElDia ? 'Todo el día' : formatoHora(evento.fecha),
    todoElDia: evento.todoElDia,
    duracionTexto: duracionTexto(evento.duracionMinutos),
    categoria: evento.categoriaEvento,
    categoriaTexto: categoriaDeEvento(evento.categoriaEvento),
    entradaLibre: evento.entradaLibre,
    costo: aNumero(evento.costo),
    requiereInscripcion: evento.requiereInscripcion,
    destacado: evento.destacadoEnPortada,
    cancelado: evento.estado === 'CANCELADO',
    lugar: lugarDe(evento),
    imagen: aImagen(evento.imagenPortada),
  }
}

/** Primer y ultimo instante de un mes, en hora de Colombia. */
function rangoDelMes(anio, mes) {
  const ultimoDia = new Date(Date.UTC(anio, mes, 0)).getUTCDate()
  return {
    desde: desdeHoraLocal(`${anio}-${String(mes).padStart(2, '0')}-01`, '00:00'),
    hasta: desdeHoraLocal(`${anio}-${String(mes).padStart(2, '0')}-${ultimoDia}`, '23:59'),
  }
}

/**
 * Listado de la agenda.
 *
 * Sin filtros de fecha muestra el mes en curso, que es lo que abre la vista.
 * Con `proximos` muestra lo que viene desde hoy, sin importar el mes.
 */
export async function listar(consulta) {
  const paginacion = paginacionDe({ ...consulta, limite: consulta.limite ?? 50 })
  const hoy = partesLocales()

  let desde = null
  let hasta = null
  let mesConsultado = null

  if (consulta.proximos) {
    desde = inicioDeHoy()
  } else {
    const anio = consulta.anio ?? hoy.anio
    const mes = consulta.mes ?? hoy.mes
    ;({ desde, hasta } = rangoDelMes(anio, mes))
    mesConsultado = { anio, mes }
  }

  const { filas, total } = await repositorio.listar(
    {
      desde,
      hasta,
      categoria: consulta.categoria,
      sitioId: consulta.sitioId,
      destacado: consulta.destacado,
    },
    paginacion,
  )

  const respuesta = listado(filas.map(aTarjeta), paginacion, total)

  // Marcas del calendario: que dias del mes tienen actividad y cuanta.
  if (mesConsultado) {
    const fechas = await repositorio.fechasConEventos(desde, hasta)
    const porDia = new Map()
    for (const f of fechas) {
      const dia = fechaLocalISO(f.fecha)
      porDia.set(dia, (porDia.get(dia) ?? 0) + f._count._all)
    }
    respuesta.mes = {
      anio: mesConsultado.anio,
      mes: mesConsultado.mes,
      nombre: MESES[mesConsultado.mes - 1],
      dias: [...porDia.entries()].map(([fecha, totalEventos]) => ({ fecha, total: totalEventos })),
    }
  }

  return respuesta
}

/** Ficha del evento, con programación, aviso de cierre de vías y relacionados. */
export async function ficha(slug) {
  const evento = await repositorio.porSlug(slug)
  if (!evento) throw new ErrorNoEncontrado('No encontramos ese evento en la agenda')

  const relacionados = await repositorio.relacionados(evento)
  const lugar = lugarDe(evento)
  const cierre = evento.cierreDeVias?.aplica ? evento.cierreDeVias : null

  return {
    ...aTarjeta(evento),
    descripcion: evento.descripcion,
    programacion: evento.programacion ?? [],
    publico: evento.publico,
    organizador: evento.organizador,
    aforo: evento.aforo,
    urlInscripcion: evento.urlInscripcion,
    ubicacion:
      evento.sitio?.latitud != null
        ? { lat: Number(evento.sitio.latitud), lng: Number(evento.sitio.longitud) }
        : null,

    // El aviso de cierre de vias es informacion de servicio: quien no va al
    // evento tambien necesita saber que la calle 51 estara cerrada.
    avisoCierreDeVias: cierre
      ? {
          tramo: cierre.tramo,
          mensaje: `Habrá cierre de vías en ${cierre.tramo} durante el evento.`,
          notificadoAMovilidad: Boolean(cierre.notificadoAMovilidad),
        }
      : null,

    urlCalendario: `/api/eventos/${evento.slug}/ics`,
    relacionados: relacionados.map(aTarjeta),

    seo: {
      ...meta({
        titulo: evento.seoTitulo || evento.titulo,
        descripcion: evento.seoDescripcion || evento.descripcion || evento.titulo,
        ruta: `/agenda/${evento.slug}`,
        imagen: evento.imagenPortada?.url ?? null,
        tipo: 'article',
        publicadoEl: evento.fechaCreacion,
        actualizadoEl: evento.fechaActualizacion,
      }),
      jsonLd: [
        jsonLdEvento(evento, {
          imagen: evento.imagenPortada?.url ?? null,
          lugar: evento.sitio ?? { nombre: lugar.nombre, direccion: lugar.direccion },
        }),
        migas([
          { texto: 'Inicio', ruta: '/' },
          { texto: 'Agenda cultural', ruta: '/agenda' },
          { texto: evento.titulo },
        ]),
      ],
    },
  }
}

/** Archivo .ics del evento, listo para descargar. */
export async function calendario(slug) {
  const evento = await repositorio.porSlug(slug)
  if (!evento) throw new ErrorNoEncontrado('No encontramos ese evento en la agenda')
  return generarIcs(evento)
}
