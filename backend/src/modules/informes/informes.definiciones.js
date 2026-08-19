/**
 * Que informe trae que columnas.
 *
 * Cada informe se declara una sola vez —titulo, columnas y como sale cada
 * fila— y los tres formatos (XLSX, PDF y CSV) leen de aqui. Asi una columna
 * nueva aparece en los tres a la vez, y no en el que alguien se acordo de
 * tocar.
 *
 * Cada definicion devuelve tambien un `resumen`: las cifras que la Secretaria
 * mira primero y que en el PDF van arriba, antes de la tabla.
 */

import { formatoLargo, formatoHora, fechaLocalISO } from '../../shared/utils/fechas.js'
import { estadoVencimiento, diasHabilesEntre, diaDelPlazo } from '../../shared/utils/dias-habiles.js'
import { evaluar } from '../sitios/sitios.calidad.js'
import * as repositorio from './informes.repository.js'

const fecha = (valor) => (valor ? formatoLargo(valor) : null)
/**
 * Fecha corta leida en hora de Colombia.
 *
 * Nunca en UTC: un plazo se guarda como las 23:59 locales, que en UTC ya es el
 * dia siguiente, y una resena de las ocho de la noche tambien. Leerlas en UTC
 * correria un dia todas las fechas del informe.
 */
const fechaCorta = (valor) => (valor ? fechaLocalISO(valor) : null)
const si = (valor) => (valor ? 'Sí' : 'No')
const numero = (valor) => (valor == null ? null : Number(valor))

/** Cuenta por clave, para los resúmenes. */
const contarPor = (filas, clave) =>
  filas.reduce((mapa, fila) => {
    const valor = typeof clave === 'function' ? clave(fila) : fila[clave]
    mapa[valor] = (mapa[valor] ?? 0) + 1
    return mapa
  }, {})

const comoLista = (conteos) =>
  Object.entries(conteos)
    .sort((a, b) => b[1] - a[1])
    .map(([etiqueta, valor]) => ({ etiqueta, valor }))

// --- Inventario -----------------------------------------------------------

const inventario = {
  clave: 'inventario',
  titulo: 'Inventario turístico',
  descripcion: 'Fichas del inventario con su estado, calidad y datos de contacto.',
  conRango: false,
  columnas: [
    { clave: 'nombre', titulo: 'Nombre', ancho: 34 },
    { clave: 'categoria', titulo: 'Categoría', ancho: 16 },
    { clave: 'estado', titulo: 'Estado', ancho: 13 },
    { clave: 'comuna', titulo: 'Comuna', ancho: 24 },
    { clave: 'direccion', titulo: 'Dirección', ancho: 30 },
    { clave: 'telefono', titulo: 'Teléfono', ancho: 16 },
    { clave: 'correo', titulo: 'Correo', ancho: 26 },
    { clave: 'entradaLibre', titulo: 'Entrada libre', ancho: 12 },
    { clave: 'calidad', titulo: 'Calidad %', ancho: 10, tipo: 'numero' },
    { clave: 'fotos', titulo: 'Fotos', ancho: 8, tipo: 'numero' },
    { clave: 'calificacion', titulo: 'Calificación', ancho: 11, tipo: 'numero' },
    { clave: 'resenas', titulo: 'Reseñas', ancho: 9, tipo: 'numero' },
    { clave: 'visitas', titulo: 'Visitas', ancho: 10, tipo: 'numero' },
    { clave: 'traducida', titulo: 'En inglés', ancho: 10 },
    { clave: 'ubicacion', titulo: 'Coordenadas', ancho: 20 },
    { clave: 'actualizado', titulo: 'Actualizada', ancho: 14 },
  ],
  async cargar() {
    const sitios = await repositorio.inventario()

    const filas = sitios.map((s) => ({
      nombre: s.nombre,
      categoria: s.categoria?.nombre ?? null,
      estado: s.estado,
      comuna: s.comuna,
      direccion: s.direccion,
      telefono: s.telefono,
      correo: s.correo,
      entradaLibre: si(s.entradaLibre),
      calidad: evaluar(s).puntaje,
      fotos: s._count.galeria,
      calificacion: numero(s.calificacionPromedio),
      resenas: s.totalResenas,
      visitas: s.totalVisitas,
      traducida: si(s.traducciones.length > 0),
      ubicacion: s.latitud != null ? `${Number(s.latitud)}, ${Number(s.longitud)}` : null,
      actualizado: fechaCorta(s.fechaActualizacion),
    }))

    const publicadas = filas.filter((f) => f.estado === 'PUBLICADO')
    const media = publicadas.length
      ? Math.round(publicadas.reduce((s, f) => s + f.calidad, 0) / publicadas.length)
      : 0

    return {
      filas,
      resumen: [
        { etiqueta: 'Fichas en total', valor: filas.length },
        { etiqueta: 'Publicadas', valor: publicadas.length },
        { etiqueta: 'Calidad media de lo publicado', valor: `${media} %` },
        { etiqueta: 'Sin ubicación en el mapa', valor: filas.filter((f) => !f.ubicacion).length },
        { etiqueta: 'Traducidas al inglés', valor: filas.filter((f) => f.traducida === 'Sí').length },
        ...comoLista(contarPor(filas, 'categoria')).slice(0, 8),
      ],
    }
  },
}

// --- Agenda ---------------------------------------------------------------

const eventos = {
  clave: 'eventos',
  titulo: 'Agenda de eventos',
  descripcion: 'Eventos programados en el periodo, con su estado y su aforo.',
  conRango: true,
  columnas: [
    { clave: 'fecha', titulo: 'Fecha', ancho: 14 },
    { clave: 'hora', titulo: 'Hora', ancho: 9 },
    { clave: 'titulo', titulo: 'Evento', ancho: 36 },
    { clave: 'categoria', titulo: 'Categoría', ancho: 14 },
    { clave: 'estado', titulo: 'Estado', ancho: 13 },
    { clave: 'lugar', titulo: 'Lugar', ancho: 30 },
    { clave: 'comuna', titulo: 'Comuna', ancho: 22 },
    { clave: 'organizador', titulo: 'Organizador', ancho: 24 },
    { clave: 'entradaLibre', titulo: 'Entrada libre', ancho: 12 },
    { clave: 'costo', titulo: 'Costo', ancho: 12, tipo: 'numero' },
    { clave: 'aforo', titulo: 'Aforo', ancho: 10, tipo: 'numero' },
    { clave: 'cierreDeVias', titulo: 'Cierra vías', ancho: 11 },
  ],
  async cargar({ desde, hasta }) {
    const registros = await repositorio.eventos(desde, hasta)

    const filas = registros.map((e) => ({
      fecha: fechaCorta(e.fecha),
      hora: e.horaInicio ?? 'Todo el día',
      titulo: e.titulo,
      categoria: e.categoriaEvento,
      estado: e.estado,
      lugar: e.sitio?.nombre ?? e.lugarTexto,
      comuna: e.sitio?.comuna ?? null,
      organizador: e.organizador,
      entradaLibre: si(e.entradaLibre),
      costo: numero(e.costo),
      aforo: e.aforo,
      cierreDeVias: si(e.cierreDeVias?.aplica),
    }))

    const aforo = filas.reduce((s, f) => s + (f.aforo ?? 0), 0)

    return {
      filas,
      resumen: [
        { etiqueta: 'Eventos en el periodo', valor: filas.length },
        { etiqueta: 'Publicados', valor: filas.filter((f) => f.estado === 'PUBLICADO').length },
        { etiqueta: 'Cancelados', valor: filas.filter((f) => f.estado === 'CANCELADO').length },
        { etiqueta: 'De entrada libre', valor: filas.filter((f) => f.entradaLibre === 'Sí').length },
        { etiqueta: 'Con cierre de vías', valor: filas.filter((f) => f.cierreDeVias === 'Sí').length },
        { etiqueta: 'Aforo declarado', valor: aforo },
        ...comoLista(contarPor(filas, 'categoria')),
      ],
    }
  },
}

// --- Solicitudes de registro ----------------------------------------------

const solicitudes = {
  clave: 'solicitudes',
  titulo: 'Solicitudes de registro',
  descripcion: 'Solicitudes radicadas en el periodo y cumplimiento de los plazos.',
  conRango: true,
  columnas: [
    { clave: 'radicado', titulo: 'Radicado', ancho: 16 },
    { clave: 'nombreSitio', titulo: 'Establecimiento', ancho: 32 },
    { clave: 'categoria', titulo: 'Categoría', ancho: 16 },
    { clave: 'contacto', titulo: 'Contacto', ancho: 26 },
    { clave: 'correo', titulo: 'Correo', ancho: 28 },
    { clave: 'estado', titulo: 'Estado', ancho: 22 },
    { clave: 'radicacion', titulo: 'Radicación', ancho: 13 },
    { clave: 'limite', titulo: 'Vence', ancho: 13 },
    { clave: 'resolucion', titulo: 'Resolución', ancho: 13 },
    { clave: 'diasHabiles', titulo: 'Días hábiles', ancho: 11, tipo: 'numero' },
    { clave: 'aTiempo', titulo: 'En plazo', ancho: 10 },
    { clave: 'asignadoA', titulo: 'Asignada a', ancho: 26 },
    { clave: 'creoSitio', titulo: 'Creó ficha', ancho: 10 },
  ],
  async cargar({ desde, hasta }) {
    const registros = await repositorio.solicitudes(desde, hasta)

    const filas = registros.map((s) => {
      const cerrada = Boolean(s.fechaResolucion)
      const dias = cerrada ? diasHabilesEntre(diaDelPlazo(s.fechaRadicacion), diaDelPlazo(s.fechaResolucion)) : null
      const aTiempo = cerrada && s.fechaLimite ? s.fechaResolucion <= s.fechaLimite : null

      return {
        radicado: s.radicado,
        nombreSitio: s.nombreSitio,
        categoria: s.categoria?.nombre ?? null,
        contacto: s.solicitanteNombre,
        correo: s.correo,
        estado: s.estado,
        radicacion: fechaCorta(s.fechaRadicacion),
        limite: fechaCorta(s.fechaLimite),
        resolucion: fechaCorta(s.fechaResolucion),
        diasHabiles: dias,
        aTiempo: aTiempo == null ? estadoVencimiento(s.fechaLimite).etiqueta : si(aTiempo),
        asignadoA: s.asignadoA?.nombreCompleto ?? 'Sin asignar',
        creoSitio: si(s.sitioCreadoId),
      }
    })

    const cerradas = filas.filter((f) => f.resolucion)
    const enPlazo = cerradas.filter((f) => f.aTiempo === 'Sí').length
    const promedio = cerradas.length
      ? Math.round((cerradas.reduce((s, f) => s + (f.diasHabiles ?? 0), 0) / cerradas.length) * 10) / 10
      : null

    return {
      filas,
      resumen: [
        { etiqueta: 'Radicadas en el periodo', valor: filas.length },
        { etiqueta: 'Resueltas', valor: cerradas.length },
        { etiqueta: 'Aprobadas', valor: filas.filter((f) => f.estado === 'APROBADA').length },
        { etiqueta: 'Rechazadas', valor: filas.filter((f) => f.estado === 'RECHAZADA').length },
        { etiqueta: 'Abiertas', valor: filas.length - cerradas.length },
        {
          etiqueta: 'Cumplimiento del plazo',
          valor: cerradas.length ? `${Math.round((enPlazo / cerradas.length) * 100)} %` : 'Sin datos',
        },
        { etiqueta: 'Promedio de días hábiles', valor: promedio ?? 'Sin datos' },
      ],
    }
  },
}

// --- PQRS -----------------------------------------------------------------

const pqrs = {
  clave: 'pqrs',
  titulo: 'PQRS',
  descripcion: 'Peticiones, quejas, reclamos y sugerencias, con el cumplimiento de los plazos de ley.',
  conRango: true,
  columnas: [
    { clave: 'radicado', titulo: 'Radicado', ancho: 17 },
    { clave: 'tipo', titulo: 'Tipo', ancho: 14 },
    { clave: 'subtipo', titulo: 'Subtipo', ancho: 22 },
    { clave: 'asunto', titulo: 'Asunto', ancho: 40 },
    { clave: 'estado', titulo: 'Estado', ancho: 13 },
    { clave: 'radicacion', titulo: 'Radicación', ancho: 13 },
    { clave: 'limite', titulo: 'Vence', ancho: 13 },
    { clave: 'respuesta', titulo: 'Respuesta', ancho: 13 },
    { clave: 'diasHabiles', titulo: 'Días hábiles', ancho: 11, tipo: 'numero' },
    { clave: 'aTiempo', titulo: 'En plazo', ancho: 10 },
    { clave: 'dependencia', titulo: 'Trasladada a', ancho: 24 },
    { clave: 'respondidaPor', titulo: 'Respondida por', ancho: 26 },
  ],
  async cargar({ desde, hasta }) {
    const registros = await repositorio.pqrs(desde, hasta)

    const filas = registros.map((p) => {
      const cerrada = Boolean(p.fechaRespuesta)
      const dias = cerrada ? diasHabilesEntre(diaDelPlazo(p.fechaRadicacion), diaDelPlazo(p.fechaRespuesta)) : null
      const aTiempo = cerrada && p.fechaLimite ? p.fechaRespuesta <= p.fechaLimite : null

      return {
        radicado: p.radicado,
        tipo: p.tipo,
        subtipo: p.subtipo,
        asunto: p.asunto,
        estado: p.estado,
        radicacion: fechaCorta(p.fechaRadicacion),
        limite: fechaCorta(p.fechaLimite),
        respuesta: fechaCorta(p.fechaRespuesta),
        diasHabiles: dias,
        aTiempo: aTiempo == null ? estadoVencimiento(p.fechaLimite).etiqueta : si(aTiempo),
        dependencia: p.dependenciaTraslado,
        respondidaPor: p.respondidoPor?.nombreCompleto ?? null,
      }
    })

    const respondidas = filas.filter((f) => f.respuesta)
    const enPlazo = respondidas.filter((f) => f.aTiempo === 'Sí').length
    const vencidas = filas.filter((f) => !f.respuesta && /Vencido/.test(f.aTiempo ?? '')).length
    const promedio = respondidas.length
      ? Math.round((respondidas.reduce((s, f) => s + (f.diasHabiles ?? 0), 0) / respondidas.length) * 10) / 10
      : null

    return {
      filas,
      resumen: [
        { etiqueta: 'Radicadas en el periodo', valor: filas.length },
        { etiqueta: 'Respondidas', valor: respondidas.length },
        { etiqueta: 'Pendientes', valor: filas.length - respondidas.length },
        { etiqueta: 'Vencidas sin responder', valor: vencidas },
        {
          etiqueta: 'Cumplimiento del plazo de ley',
          valor: respondidas.length ? `${Math.round((enPlazo / respondidas.length) * 100)} %` : 'Sin datos',
        },
        { etiqueta: 'Promedio de días hábiles', valor: promedio ?? 'Sin datos' },
        ...comoLista(contarPor(filas, 'tipo')),
      ],
    }
  },
}

// --- Reseñas --------------------------------------------------------------

const resenas = {
  clave: 'resenas',
  titulo: 'Reseñas de visitantes',
  descripcion: 'Opiniones recibidas en el periodo y su moderación.',
  conRango: true,
  columnas: [
    { clave: 'fecha', titulo: 'Fecha', ancho: 13 },
    { clave: 'sitio', titulo: 'Sitio', ancho: 34 },
    { clave: 'calificacion', titulo: 'Estrellas', ancho: 10, tipo: 'numero' },
    { clave: 'nombre', titulo: 'Visitante', ancho: 22 },
    { clave: 'estado', titulo: 'Estado', ancho: 13 },
    { clave: 'comentario', titulo: 'Comentario', ancho: 60 },
    { clave: 'moderadaPor', titulo: 'Moderada por', ancho: 26 },
  ],
  async cargar({ desde, hasta }) {
    const registros = await repositorio.resenas(desde, hasta)

    const filas = registros.map((r) => ({
      fecha: fechaCorta(r.fechaCreacion),
      sitio: r.sitio?.nombre ?? null,
      calificacion: r.calificacion,
      nombre: r.nombreVisitante,
      estado: r.estado,
      comentario: r.comentario,
      moderadaPor: r.moderadaPor?.nombreCompleto ?? null,
    }))

    const media = filas.length
      ? Math.round((filas.reduce((s, f) => s + f.calificacion, 0) / filas.length) * 10) / 10
      : null

    return {
      filas,
      resumen: [
        { etiqueta: 'Reseñas recibidas', valor: filas.length },
        { etiqueta: 'Aprobadas', valor: filas.filter((f) => f.estado === 'APROBADA').length },
        { etiqueta: 'Rechazadas', valor: filas.filter((f) => f.estado === 'RECHAZADA').length },
        { etiqueta: 'Pendientes de moderar', valor: filas.filter((f) => f.estado === 'PENDIENTE').length },
        { etiqueta: 'Calificación media', valor: media ?? 'Sin datos' },
      ],
    }
  },
}

/** Todos los informes que el panel puede pedir. */
export const INFORMES = { inventario, eventos, solicitudes, pqrs, resenas }

export const CLAVES = Object.keys(INFORMES)

/** Catálogo para el desplegable del panel. */
export const catalogo = () =>
  CLAVES.map((clave) => ({
    clave,
    titulo: INFORMES[clave].titulo,
    descripcion: INFORMES[clave].descripcion,
    conRango: INFORMES[clave].conRango,
  }))

export { fecha, formatoHora }
