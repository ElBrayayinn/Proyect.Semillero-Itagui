/** Controladores de las solicitudes de registro. */

import * as servicio from './solicitudes.service.js'

// --- Publico --------------------------------------------------------------

export async function radicar(req, res) {
  const archivos = req.files ?? {}
  const resultado = await servicio.radicar(req.validado.cuerpo, {
    fotos: archivos.fotos ?? [],
    camaraComercio: archivos.camaraComercio ?? [],
    autorizacion: archivos.autorizacionImagenes ?? [],
  })
  res.status(201).json(resultado)
}

export async function estadoPublico(req, res) {
  const { radicado, correo } = req.validado.cuerpo
  res.json(await servicio.estadoPublico(radicado, correo))
}

// --- Panel ----------------------------------------------------------------

export async function listar(req, res) {
  res.json(await servicio.listar(req.usuario, req.validado.consulta))
}

export async function detalle(req, res) {
  res.json(await servicio.detalle(req.usuario, req.validado.params.id))
}

export async function asignar(req, res) {
  res.locals.auditado = true
  res.json(
    await servicio.asignar(req.usuario, req.validado.params.id, req.validado.cuerpo.usuarioId, req),
  )
}

export async function asignarLote(req, res) {
  res.locals.auditado = true
  const { ids, usuarioId } = req.validado.cuerpo
  res.json(await servicio.asignarLote(req.usuario, ids, usuarioId, req))
}

export async function verificacion(req, res) {
  res.locals.auditado = true
  res.json(
    await servicio.guardarVerificacion(req.usuario, req.validado.params.id, req.validado.cuerpo, req),
  )
}

export async function visita(req, res) {
  res.locals.auditado = true
  res.json(
    await servicio.agendarVisita(req.usuario, req.validado.params.id, req.validado.cuerpo, req),
  )
}

export async function aprobar(req, res) {
  res.locals.auditado = true
  res.json(await servicio.aprobar(req.usuario, req.validado.params.id, req))
}

export async function rechazar(req, res) {
  res.locals.auditado = true
  res.json(await servicio.rechazar(req.usuario, req.validado.params.id, req.validado.cuerpo, req))
}

export async function corregir(req, res) {
  res.locals.auditado = true
  res.json(
    await servicio.pedirCorreccion(req.usuario, req.validado.params.id, req.validado.cuerpo, req),
  )
}
