/** Controladores del inventario de sitios. */

import { registrarDesde } from '../analitica/analitica.service.js'
import * as servicio from './sitios.service.js'

export async function listar(req, res) {
  res.json(await servicio.listar(req.validado.consulta))
}

export async function ficha(req, res) {
  const sitio = await servicio.ficha(req.validado.params.slug)
  registrarDesde(req, { tipo: 'VISTA_SITIO', entidadId: sitio.id })
  res.json(sitio)
}

export async function cercanos(req, res) {
  res.json(await servicio.cercanos(req.validado.params.slug, req.validado.consulta.radio))
}

export async function mapa(_req, res) {
  res.json(await servicio.mapa())
}

export async function comunas(_req, res) {
  res.json(await servicio.comunas())
}

export async function alojamiento(req, res) {
  res.json(await servicio.alojamiento(req.validado.consulta))
}

export async function gastronomia(req, res) {
  res.json(await servicio.gastronomia(req.validado.consulta))
}
