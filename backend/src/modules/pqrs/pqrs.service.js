/**
 * Peticiones, quejas, reclamos, sugerencias y felicitaciones.
 *
 * El plazo es de ley (articulo 14 de la Ley 1755 de 2015) y se calcula en dias
 * habiles colombianos al radicar: 15 dias una peticion de interes general, 10
 * una queja, un reclamo o una solicitud de informacion, y 30 una consulta
 * especializada. El plazo no lo escribe nadie a mano: lo deduce el tipo.
 *
 * Trasladar tambien es responder: el articulo 21 obliga a remitir dentro de
 * los cinco dias siguientes y a avisarle al ciudadano, y eso es exactamente lo
 * que hace `trasladar`.
 */

import { ErrorNoEncontrado, ErrorReglaDeNegocio } from '../../shared/errors/index.js'
import { paginacionDe, listado } from '../../shared/utils/respuestas.js'
import { hoyUTC, formatoLargo, desdeHoraLocal, partesLocales } from '../../shared/utils/fechas.js'
import {
  calcularFechaLimite,
  estadoVencimiento,
  diasHabilesEntre,
  diaDelPlazo,
  plazoPqrs,
} from '../../shared/utils/dias-habiles.js'
import { exigir } from '../../shared/lib/permisos.js'
import { registrarDesde } from '../../shared/lib/auditoria.js'
import { procesarAdjuntos } from '../../shared/lib/adjuntos.js'
import { enviarPlantilla } from '../../shared/lib/correo.js'
import { pqrsRadicada, pqrsRespondida, pqrsTrasladada } from '../../shared/lib/plantillas-correo.js'
import * as repositorio from './pqrs.repository.js'

/** Estados en los que el radicado sigue corriendo contra el plazo. */
const ABIERTOS = ['RECIBIDA', 'ASIGNADA']

export const ETIQUETAS_TIPO = {
  PETICION: 'Petición',
  QUEJA: 'Queja',
  RECLAMO: 'Reclamo',
  SUGERENCIA: 'Sugerencia',
  FELICITACION: 'Felicitación',
}

export const ETIQUETAS_ESTADO = {
  RECIBIDA: 'Recibida',
  ASIGNADA: 'Asignada',
  RESPONDIDA: 'Respondida',
  TRASLADADA: 'Trasladada',
  CERRADA: 'Cerrada',
}

// --- Formulario publico ---------------------------------------------------

/** Radica una PQRS y devuelve su radicado y su plazo. */
export async function radicar(datos, archivos = []) {
  // Solo las peticiones se subdividen. Una queja con subtipo «consulta
  // especializada» se colaria por un plazo de 30 dias que no le corresponde.
  const subtipo = datos.tipo === 'PETICION' ? (datos.subtipo ?? 'INTERES_GENERAL') : null
  if (datos.subtipo && datos.tipo !== 'PETICION') {
    throw new ErrorReglaDeNegocio('Solo las peticiones se clasifican en subtipos', {
      subtipo: 'Este tipo de solicitud no lleva subtipo',
    })
  }

  const adjuntos = await procesarAdjuntos(archivos, { carpeta: 'pqrs' })

  const fechaRadicacion = new Date()
  const dias = plazoPqrs(datos.tipo, subtipo)
  const fechaLimite = calcularFechaLimite(fechaRadicacion, dias)

  const pqrs = await repositorio.crear(
    {
      tipo: datos.tipo,
      subtipo,
      nombreCompleto: datos.nombreCompleto,
      documento: datos.documento ?? null,
      correo: datos.correo,
      telefono: datos.telefono ?? null,
      asunto: datos.asunto,
      descripcion: datos.descripcion,
      sitioRelacionadoId: datos.sitioRelacionadoId ?? null,
      estado: 'RECIBIDA',
      aceptaTratamientoDatos: true,
      fechaTratamientoDatos: fechaRadicacion,
      fechaRadicacion,
      fechaLimite,
      diasHabilesRestantes: dias,
    },
    adjuntos,
  )

  await enviarPlantilla(
    pqrs.correo,
    pqrsRadicada({
      nombre: pqrs.nombreCompleto.split(' ')[0],
      radicado: pqrs.radicado,
      tipo: ETIQUETAS_TIPO[pqrs.tipo],
      fechaLimite: pqrs.fechaLimite,
      diasPlazo: dias,
    }),
  )

  return {
    radicado: pqrs.radicado,
    tipo: pqrs.tipo,
    estado: pqrs.estado,
    diasPlazo: dias,
    fechaRadicacion: pqrs.fechaRadicacion,
    fechaLimite: pqrs.fechaLimite,
    fechaLimiteTexto: formatoLargo(pqrs.fechaLimite),
    mensaje: `Radicamos tu ${ETIQUETAS_TIPO[pqrs.tipo].toLowerCase()} con el número ${pqrs.radicado}. Tenemos ${dias} días hábiles para responderte`,
  }
}

/**
 * Consulta publica por radicado.
 *
 * Igual que en las solicitudes, solo cuenta lo que quien radico ya sabe: nada
 * de documento, telefono ni adjuntos. La respuesta si viaja, porque es
 * justamente lo que la persona viene a buscar.
 */
/**
 * Estado de una PQRS para quien la radicó.
 *
 * Exige el radicado y el correo, y cuando no casan responde exactamente lo
 * mismo que cuando el radicado no existe. Distinguir los dos casos convertiría
 * el endpoint en un oráculo: con los radicados siendo correlativos, se podría
 * confirmar cuáles existen y a qué correo pertenecen probando de uno en uno.
 */
export async function estadoPublico(radicado, correo) {
  const pqrs = await repositorio.porRadicado(radicado)

  const noEncontrado = new ErrorNoEncontrado(
    'No encontramos ninguna PQRS con ese radicado y ese correo',
  )
  if (!pqrs) throw noEncontrado
  if (String(pqrs.correo ?? '').toLowerCase() !== String(correo ?? '').toLowerCase()) {
    throw noEncontrado
  }

  return {
    radicado: pqrs.radicado,
    tipo: pqrs.tipo,
    tipoTexto: ETIQUETAS_TIPO[pqrs.tipo],
    asunto: pqrs.asunto,
    estado: pqrs.estado,
    estadoTexto: ETIQUETAS_ESTADO[pqrs.estado],
    fechaRadicacion: pqrs.fechaRadicacion,
    fechaRadicacionTexto: formatoLargo(pqrs.fechaRadicacion),
    fechaLimite: pqrs.fechaLimite,
    fechaLimiteTexto: pqrs.fechaLimite ? formatoLargo(pqrs.fechaLimite) : null,
    plazo: ABIERTOS.includes(pqrs.estado) ? estadoVencimiento(pqrs.fechaLimite) : null,
    respuesta: ['RESPONDIDA', 'CERRADA'].includes(pqrs.estado) ? pqrs.respuesta : null,
    fechaRespuesta: pqrs.fechaRespuesta,
    dependenciaTraslado: pqrs.estado === 'TRASLADADA' ? pqrs.dependenciaTraslado : null,
    linea: lineaDeTiempo(pqrs),
  }
}

function lineaDeTiempo(pqrs) {
  const pasos = [
    { paso: 'Radicada', fecha: pqrs.fechaRadicacion, cumplido: true },
    {
      paso: 'Asignada',
      fecha: pqrs.asignadoAId ? pqrs.fechaActualizacion : null,
      cumplido: Boolean(pqrs.asignadoAId),
    },
  ]

  if (pqrs.estado === 'TRASLADADA') {
    pasos.push({ paso: 'Trasladada', fecha: pqrs.fechaActualizacion, cumplido: true })
  }

  pasos.push({
    paso: 'Respondida',
    fecha: pqrs.fechaRespuesta,
    cumplido: Boolean(pqrs.fechaRespuesta),
  })

  return pasos
}

// --- Bandeja del panel ----------------------------------------------------

function aFila(pqrs) {
  return {
    id: pqrs.id,
    radicado: pqrs.radicado,
    tipo: pqrs.tipo,
    tipoTexto: ETIQUETAS_TIPO[pqrs.tipo],
    subtipo: pqrs.subtipo,
    asunto: pqrs.asunto,
    ciudadano: pqrs.nombreCompleto,
    correo: pqrs.correo,
    estado: pqrs.estado,
    estadoTexto: ETIQUETAS_ESTADO[pqrs.estado],
    fechaRadicacion: pqrs.fechaRadicacion,
    fechaLimite: pqrs.fechaLimite,
    fechaRespuesta: pqrs.fechaRespuesta,
    asignadoA: pqrs.asignadoA,
    sitioRelacionado: pqrs.sitioRelacionado,
    totalAdjuntos: pqrs._count?.adjuntos ?? pqrs.adjuntos?.length ?? 0,
    dependenciaTraslado: pqrs.dependenciaTraslado,
    /// El plazo se recalcula al vuelo: la columna es solo para ordenar y filtrar.
    plazo: ABIERTOS.includes(pqrs.estado) ? estadoVencimiento(pqrs.fechaLimite) : null,
  }
}

export async function listar(usuario, consulta) {
  exigir(usuario, 'pqrs.ver')
  const paginacion = paginacionDe(consulta)

  const { filas, total } = await repositorio.listar(
    {
      estado: consulta.estado,
      tipo: consulta.tipo,
      asignadoAId: consulta.asignadoA,
      sinAsignar: consulta.sinAsignar,
      texto: consulta.q,
      hasta: consulta.porVencer ? new Date() : undefined,
    },
    paginacion,
  )

  const respuesta = listado(filas.map(aFila), paginacion, total)
  respuesta.conteos = await conteos()
  return respuesta
}

async function conteos() {
  const filas = await repositorio.contarPorEstado()
  const porEstado = Object.fromEntries(filas.map((f) => [f.estado, f._count.estado]))
  return {
    ...porEstado,
    abiertas: ABIERTOS.reduce((suma, estado) => suma + (porEstado[estado] ?? 0), 0),
  }
}

export async function detalle(usuario, id) {
  exigir(usuario, 'pqrs.ver')
  const pqrs = await exigirPqrs(id)

  return {
    ...aFila(pqrs),
    documento: pqrs.documento,
    telefono: pqrs.telefono,
    descripcion: pqrs.descripcion,
    respuesta: pqrs.respuesta,
    respondidoPor: pqrs.respondidoPor,
    aceptaTratamientoDatos: pqrs.aceptaTratamientoDatos,
    fechaTratamientoDatos: pqrs.fechaTratamientoDatos,
    adjuntos: pqrs.adjuntos.map((a) => ({
      id: a.media.id,
      url: a.media.url,
      miniatura: a.media.urlMiniatura,
      nombreArchivo: a.media.nombreArchivo,
      mimeType: a.media.mimeType,
      tamanoBytes: a.media.tamanoBytes,
    })),
    linea: lineaDeTiempo(pqrs),
  }
}

async function exigirPqrs(id) {
  const pqrs = await repositorio.porId(id)
  if (!pqrs) throw new ErrorNoEncontrado('No encontramos ese radicado')
  return pqrs
}

/**
 * Participio masculino de cada estado: el mensaje habla del *radicado*, no de
 * la peticion, y «el radicado ya está cerrada» chirría.
 */
const YA_ESTA = {
  RESPONDIDA: 'respondido',
  TRASLADADA: 'trasladado',
  CERRADA: 'cerrado',
}

/** Un radicado ya respondido, trasladado o cerrado no se vuelve a responder. */
function exigirAbierta(pqrs) {
  if (!ABIERTOS.includes(pqrs.estado)) {
    throw new ErrorReglaDeNegocio(
      `El radicado ${pqrs.radicado} ya está ${YA_ESTA[pqrs.estado] ?? 'resuelto'}`,
      null,
      'PQRS_CERRADA',
    )
  }
}

export async function asignar(usuario, id, usuarioId, req) {
  exigir(usuario, 'pqrs.responder')
  const pqrs = await exigirPqrs(id)
  exigirAbierta(pqrs)

  const actualizada = await repositorio.actualizar(id, {
    asignadoAId: usuarioId,
    estado: 'ASIGNADA',
  })

  await registrarDesde(req, {
    accion: 'asignar',
    entidad: 'pqrs',
    entidadId: pqrs.radicado,
    cambios: { antes: { asignadoAId: pqrs.asignadoAId }, despues: { asignadoAId: usuarioId } },
  })

  return aFila(actualizada)
}

/** Responde, envía el correo y cierra el radicado. */
export async function responder(usuario, id, datos, req) {
  exigir(usuario, 'pqrs.responder')
  const pqrs = await exigirPqrs(id)
  exigirAbierta(pqrs)

  const fechaRespuesta = new Date()
  const actualizada = await repositorio.actualizar(id, {
    respuesta: datos.respuesta,
    respondidoPorId: usuario.id,
    fechaRespuesta,
    estado: datos.cerrar ? 'CERRADA' : 'RESPONDIDA',
    diasHabilesRestantes: null,
  })

  const envio = await enviarPlantilla(
    pqrs.correo,
    pqrsRespondida({
      nombre: pqrs.nombreCompleto.split(' ')[0],
      radicado: pqrs.radicado,
      asunto: pqrs.asunto,
      respuesta: datos.respuesta.replace(/\n/g, '<br>'),
    }),
  )

  await registrarDesde(req, {
    accion: 'responder',
    entidad: 'pqrs',
    entidadId: pqrs.radicado,
    cambios: { antes: { estado: pqrs.estado }, despues: { estado: actualizada.estado } },
  })

  // Si el plazo ya habia vencido, la respuesta lo dice: el informe mensual
  // cuenta los radicados atendidos fuera de termino y conviene saberlo aqui.
  const aTiempo = pqrs.fechaLimite
    ? diasHabilesEntre(hoyUTC(fechaRespuesta), diaDelPlazo(pqrs.fechaLimite)) >= 0
    : true

  return {
    ...aFila(actualizada),
    correoEnviado: envio.enviado,
    aTiempo,
    mensaje: aTiempo
      ? `Respondimos el radicado ${pqrs.radicado} y le avisamos a ${pqrs.correo}`
      : `Respondimos el radicado ${pqrs.radicado} fuera del plazo de ley; quedó registrado así en el informe`,
  }
}

/** Traslada a la dependencia competente y avisa al ciudadano. */
export async function trasladar(usuario, id, datos, req) {
  exigir(usuario, 'pqrs.responder')
  const pqrs = await exigirPqrs(id)
  exigirAbierta(pqrs)

  const actualizada = await repositorio.actualizar(id, {
    estado: 'TRASLADADA',
    dependenciaTraslado: datos.dependencia,
    respuesta: datos.nota ?? null,
    respondidoPorId: usuario.id,
    fechaRespuesta: new Date(),
  })

  await enviarPlantilla(
    pqrs.correo,
    pqrsTrasladada({
      nombre: pqrs.nombreCompleto.split(' ')[0],
      radicado: pqrs.radicado,
      dependencia: datos.dependencia,
    }),
  )

  await registrarDesde(req, {
    accion: 'trasladar',
    entidad: 'pqrs',
    entidadId: pqrs.radicado,
    cambios: { antes: { estado: pqrs.estado }, despues: { estado: 'TRASLADADA', dependenciaTraslado: datos.dependencia } },
  })

  return {
    ...aFila(actualizada),
    mensaje: `Trasladamos el radicado ${pqrs.radicado} a ${datos.dependencia} y le avisamos al ciudadano`,
  }
}

/** Plantillas de respuesta que ofrece el editor. */
export async function plantillas(usuario, tipo) {
  exigir(usuario, 'pqrs.ver')
  return { datos: await repositorio.plantillas(tipo) }
}

/**
 * Informe mensual.
 *
 * Es el reporte que la dependencia entrega: cuantas entraron, de que tipo,
 * cuantas se respondieron dentro del plazo y cuanto se tardo en promedio.
 */
export async function informeMensual(usuario, { mes, anio } = {}) {
  exigir(usuario, 'pqrs.ver')

  const hoy = partesLocales()
  const anioInforme = anio ?? hoy.anio
  const mesInforme = mes ?? hoy.mes
  const ultimoDia = new Date(Date.UTC(anioInforme, mesInforme, 0)).getUTCDate()
  const mm = String(mesInforme).padStart(2, '0')

  const desde = desdeHoraLocal(`${anioInforme}-${mm}-01`, '00:00')
  const hasta = desdeHoraLocal(`${anioInforme}-${mm}-${ultimoDia}`, '23:59')

  const [radicadas, respondidas, porTipo] = await Promise.all([
    repositorio.radicadasEnRango(desde, hasta),
    repositorio.respondidasEnRango(desde, hasta),
    repositorio.contarPorTipo(desde, hasta),
  ])

  let aTiempo = 0
  let fueraDePlazo = 0
  let sumaDias = 0

  for (const p of respondidas) {
    const dias = diasHabilesEntre(hoyUTC(p.fechaRadicacion), hoyUTC(p.fechaRespuesta))
    sumaDias += dias
    if (p.fechaLimite && hoyUTC(p.fechaRespuesta) > diaDelPlazo(p.fechaLimite)) fueraDePlazo += 1
    else aTiempo += 1
  }

  const pendientes = radicadas.filter((p) => ABIERTOS.includes(p.estado))
  const vencidas = pendientes.filter((p) => p.fechaLimite && p.fechaLimite < new Date())

  return {
    periodo: { anio: anioInforme, mes: mesInforme, desde, hasta },
    radicadas: radicadas.length,
    respondidas: respondidas.length,
    pendientes: pendientes.length,
    vencidas: vencidas.length,
    aTiempo,
    fueraDePlazo,
    cumplimiento:
      respondidas.length > 0 ? Math.round((aTiempo / respondidas.length) * 100) : null,
    promedioDiasHabiles:
      respondidas.length > 0 ? Number((sumaDias / respondidas.length).toFixed(1)) : null,
    porTipo: porTipo.map((t) => ({
      tipo: t.tipo,
      etiqueta: ETIQUETAS_TIPO[t.tipo],
      total: t._count.tipo,
      plazoDias: plazoPqrs(t.tipo, null),
    })),
  }
}

/** Resumen para las tarjetas del panel. */
export async function resumen(usuario) {
  exigir(usuario, 'pqrs.ver')
  return conteos()
}
