/** Controladores del buscador. */

import { dispositivoDe } from '../analitica/analitica.service.js'
import * as servicio from './busqueda.service.js'

export async function buscar(req, res) {
  res.json(
    await servicio.buscar(req.validado.consulta, {
      sesionId: req.get('x-sesion') ?? null,
      dispositivo: dispositivoDe(req.get('user-agent')),
    }),
  )
}

export async function sugerencias(req, res) {
  // El autocompletado se consulta en cada pulsacion: la respuesta puede
  // cachearse unos segundos en el navegador sin que nadie note el desfase.
  res.setHeader('Cache-Control', 'private, max-age=30')
  res.json(await servicio.sugerencias(req.validado.consulta))
}

export async function populares(req, res) {
  const { dias, limite } = req.validado.consulta
  res.setHeader('Cache-Control', 'public, max-age=300')
  res.json(await servicio.populares(dias, limite))
}
