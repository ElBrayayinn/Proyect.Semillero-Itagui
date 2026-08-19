/**
 * Plantillas de respuesta de PQRS.
 *
 * Son los textos que el panel ofrece al responder. Se guardan con marcadores
 * —`{{nombre}}`, `{{radicado}}`— que el editor reemplaza al usarlas; aquí solo
 * se listan y se comprueba que los marcadores escritos existan, para que nadie
 * envíe una respuesta con un `{{nombfe}}` sin sustituir.
 */

import { ErrorNoEncontrado, ErrorConflicto, ErrorReglaDeNegocio } from '../../shared/errors/index.js'
import { exigir } from '../../shared/lib/permisos.js'
import { registrarDesde } from '../../shared/lib/auditoria.js'
import * as repositorio from './plantillas.repository.js'

/**
 * Marcadores que el panel sabe reemplazar.
 *
 * `respuesta` y `solicitud` son los huecos que el editor rellena a mano al
 * responder: la plantilla pone el marco institucional y deja marcado dónde va
 * el contenido propio de cada caso.
 */
export const MARCADORES = {
  nombre: 'Nombre de quien radicó',
  radicado: 'Número de radicado',
  asunto: 'Asunto de la PQRS',
  fecha: 'Fecha de radicación',
  dependencia: 'Dependencia responsable',
  solicitud: 'Lo que pidió el ciudadano, resumido',
  respuesta: 'Cuerpo de la respuesta, que redacta quien atiende',
}

const USADOS = /\{\{\s*([a-zA-ZáéíóúñÁÉÍÓÚÑ_]+)\s*\}\}/g

/** Marcadores presentes en el cuerpo. */
export function marcadoresDe(cuerpo) {
  const encontrados = [...String(cuerpo ?? '').matchAll(USADOS)].map((m) => m[1])
  return [...new Set(encontrados)]
}

/** Rechaza los marcadores que el panel no sabría reemplazar. */
function exigirMarcadoresValidos(cuerpo) {
  const desconocidos = marcadoresDe(cuerpo).filter((m) => !(m in MARCADORES))
  if (!desconocidos.length) return

  throw new ErrorReglaDeNegocio(
    `Estos marcadores no existen y saldrían tal cual en el correo: ${desconocidos.map((d) => `{{${d}}}`).join(', ')}`,
    { cuerpo: `Marcadores disponibles: ${Object.keys(MARCADORES).map((m) => `{{${m}}}`).join(', ')}` },
    'MARCADOR_DESCONOCIDO',
  )
}

const aFila = (plantilla) => ({
  id: plantilla.id,
  nombre: plantilla.nombre,
  cuerpo: plantilla.cuerpo,
  tipoAplicable: plantilla.tipoAplicable,
  aplicaA: plantilla.tipoAplicable ?? 'Cualquier PQRS',
  activa: plantilla.activa,
  marcadores: marcadoresDe(plantilla.cuerpo),
  actualizadoEl: plantilla.fechaActualizacion,
})

export async function listar(usuario, consulta) {
  exigir(usuario, 'pqrs.ver')
  const filas = await repositorio.listar({
    tipo: consulta.tipo,
    activa: consulta.activa,
    texto: consulta.q,
  })

  return { datos: filas.map(aFila), marcadores: MARCADORES }
}

async function exigirPlantilla(id) {
  const plantilla = await repositorio.porId(id)
  if (!plantilla) throw new ErrorNoEncontrado('No encontramos esa plantilla')
  return plantilla
}

export async function detalle(usuario, id) {
  exigir(usuario, 'pqrs.ver')
  return aFila(await exigirPlantilla(id))
}

export async function crear(usuario, datos, req) {
  exigir(usuario, 'pqrs.responder')
  exigirMarcadoresValidos(datos.cuerpo)

  if (await repositorio.porNombre(datos.nombre)) {
    throw new ErrorConflicto(`Ya hay una plantilla llamada «${datos.nombre}»`, {
      nombre: 'Ya existe',
    })
  }

  const plantilla = await repositorio.crear(datos)

  await registrarDesde(req, {
    accion: 'crear',
    entidad: 'plantilla',
    entidadId: plantilla.id,
    cambios: { despues: { nombre: plantilla.nombre } },
  })

  return aFila(plantilla)
}

export async function actualizar(usuario, id, datos, req) {
  exigir(usuario, 'pqrs.responder')
  const antes = await exigirPlantilla(id)
  if (datos.cuerpo) exigirMarcadoresValidos(datos.cuerpo)

  const plantilla = await repositorio.actualizar(id, datos)

  await registrarDesde(req, {
    accion: 'actualizar',
    entidad: 'plantilla',
    entidadId: id,
    cambios: { antes: { nombre: antes.nombre }, despues: { nombre: plantilla.nombre } },
  })

  return aFila(plantilla)
}

/**
 * Elimina una plantilla.
 *
 * Solo si ya estaba desactivada: quitar de golpe un texto que alguien usa a
 * diario obliga a redactarlo de memoria en la siguiente respuesta.
 */
export async function eliminar(usuario, id, req) {
  exigir(usuario, 'pqrs.responder')
  const plantilla = await exigirPlantilla(id)

  if (plantilla.activa) {
    throw new ErrorReglaDeNegocio(
      'Desactiva la plantilla antes de eliminarla, para que nadie la pierda a mitad de una respuesta',
      null,
      'PLANTILLA_ACTIVA',
    )
  }

  await repositorio.eliminar(id)
  await registrarDesde(req, {
    accion: 'eliminar',
    entidad: 'plantilla',
    entidadId: id,
    cambios: { antes: { nombre: plantilla.nombre } },
  })

  return { eliminado: true, mensaje: `Se eliminó la plantilla «${plantilla.nombre}»` }
}
