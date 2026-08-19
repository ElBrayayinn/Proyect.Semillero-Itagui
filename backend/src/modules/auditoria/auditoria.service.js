/**
 * Consulta del registro de auditoría.
 *
 * La tabla guarda `accion`, `entidad` y un diff; el panel necesita frases. Este
 * service las redacta: «Ana Gómez publicó la ficha del sitio», con la hora en
 * horario de Bogotá y el detalle del cambio a la vista. Un registro que hay que
 * descifrar no se consulta, y una auditoría que no se consulta no sirve.
 */

import { paginacionDe, listado } from '../../shared/utils/respuestas.js'
import { exigir } from '../../shared/lib/permisos.js'
import { formatoLargo, formatoHora } from '../../shared/utils/fechas.js'
import * as repositorio from './auditoria.repository.js'

const ACCIONES = {
  crear: 'creó',
  actualizar: 'actualizó',
  eliminar: 'eliminó',
  publicar: 'publicó',
  'cambiar-estado': 'cambió el estado de',
  'restaurar-version': 'restauró una versión de',
  traducir: 'tradujo',
  reordenar: 'reordenó',
  'reordenar-paradas': 'reordenó las paradas de',
  programar: 'programó la publicación de',
  subir: 'subió',
  asignar: 'asignó',
  verificar: 'registró la verificación de',
  'agendar-visita': 'agendó la visita de',
  aprobar: 'aprobó',
  rechazar: 'rechazó',
  corregir: 'pidió corrección de',
  responder: 'respondió',
  trasladar: 'trasladó',
  'aprobar-resena': 'aprobó',
  'rechazar-resena': 'rechazó',
  'aprobar-aporte': 'aprobó',
  'rechazar-aporte': 'rechazó',
  activar: 'activó',
  desactivar: 'desactivó',
  reinvitar: 'reenvió la invitación de',
  configurar: 'cambió',
  'generar-informe': 'generó',
  exportar: 'exportó',
  'iniciar-sesion': 'inició sesión',
  'cerrar-sesion': 'cerró sesión',
  'restablecer-contrasena': 'restableció su contraseña',
  'aceptar-invitacion': 'activó su cuenta',
  'cambiar-contrasena': 'cambió su contraseña',
}

const ENTIDADES = {
  sitio: 'la ficha',
  evento: 'el evento',
  recorrido: 'el recorrido',
  categoria: 'la categoría',
  media: 'archivos',
  coleccion: 'la colección',
  solicitud: 'la solicitud',
  pqrs: 'la PQRS',
  resena: 'la reseña',
  aporte: 'el aporte',
  usuario: 'la cuenta',
  plantilla: 'la plantilla',
  configuracion: 'la configuración del portal',
  informe: 'el informe',
}

/** Acciones que se cuentan solas: no llevan complemento. */
const SIN_COMPLEMENTO = new Set([
  'iniciar-sesion',
  'cerrar-sesion',
  'restablecer-contrasena',
  'aceptar-invitacion',
  'cambiar-contrasena',
])

/** Frase legible del movimiento. */
export function redactar(registro) {
  const quien = registro.usuario?.nombreCompleto ?? 'Alguien'
  const verbo = ACCIONES[registro.accion] ?? registro.accion
  if (SIN_COMPLEMENTO.has(registro.accion)) return `${quien} ${verbo}`

  const que = ENTIDADES[registro.entidad] ?? registro.entidad
  const referencia = referenciaDe(registro)
  return `${quien} ${verbo} ${que}${referencia ? ` «${referencia}»` : ''}`
}

/** Nombre del objeto tocado, si el diff lo guardó. */
function referenciaDe(registro) {
  const { antes, despues } = registro.cambios ?? {}
  const fuente = { ...(antes ?? {}), ...(despues ?? {}) }
  return (
    fuente.nombre ??
    fuente.titulo ??
    fuente.radicado ??
    fuente.correo ??
    fuente.nombreArchivo ??
    fuente.informe ??
    null
  )
}

const aFila = (registro) => ({
  id: registro.id,
  accion: registro.accion,
  entidad: registro.entidad,
  entidadId: registro.entidadId,
  cambios: registro.cambios,
  ip: registro.ip,
  fecha: registro.fecha,
  fechaTexto: `${formatoLargo(registro.fecha)}, ${formatoHora(registro.fecha)}`,
  usuario: registro.usuario,
  texto: redactar(registro),
})

export async function listar(usuario, consulta) {
  exigir(usuario, 'auditoria.ver')
  const paginacion = paginacionDe(consulta)

  const { filas, total } = await repositorio.listar(
    {
      usuarioId: consulta.usuarioId,
      entidad: consulta.entidad,
      entidadId: consulta.entidadId,
      accion: consulta.accion,
      desde: consulta.desde,
      hasta: consulta.hasta,
    },
    paginacion,
  )

  const respuesta = listado(filas.map(aFila), paginacion, total)

  const [entidades, acciones] = await Promise.all([
    repositorio.entidades(),
    repositorio.acciones(),
  ])
  respuesta.filtros = {
    entidades: entidades.map((e) => ({
      valor: e.entidad,
      texto: ENTIDADES[e.entidad] ?? e.entidad,
      total: e._count.entidad,
    })),
    acciones: acciones.map((a) => ({
      valor: a.accion,
      texto: ACCIONES[a.accion] ?? a.accion,
      total: a._count.accion,
    })),
  }

  return respuesta
}

/** Actividad reciente para el resumen del panel. */
export async function recientes(limite = 8) {
  return (await repositorio.recientes(limite)).map(aFila)
}
