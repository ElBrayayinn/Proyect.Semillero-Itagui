/**
 * Resenas de visitantes.
 *
 * Entran siempre como PENDIENTE y no aparecen en el portal hasta que alguien
 * del panel las aprueba; tampoco mueven la calificacion del sitio mientras
 * tanto. Si la Secretaria apaga la bandera `permitirResenas`, el formulario
 * deja de aceptar envios y lo dice con claridad, en vez de tragarselos.
 */

import { ErrorReglaDeNegocio } from '../../shared/errors/index.js'
import { paginacionDe, listado } from '../../shared/utils/respuestas.js'
import { bandera } from '../configuracion/configuracion.service.js'
import { exigirIdPorSlug } from '../sitios/sitios.service.js'
import * as repositorio from './resenas.repository.js'

/** Resena tal como se muestra: sin correo ni nada que identifique de mas. */
const aPublica = (resena) => ({
  id: resena.id,
  calificacion: resena.calificacion,
  comentario: resena.comentario,
  nombre: resena.nombreVisitante,
  fecha: resena.fechaCreacion,
})

/** Listado paginado de un sitio, con el histograma de estrellas. */
export async function listarDeSitio(slug, consulta) {
  const sitio = await exigirIdPorSlug(slug)
  const paginacion = paginacionDe(consulta)

  const [{ filas, total }, distribucion] = await Promise.all([
    repositorio.aprobadasDeSitio(sitio.id, paginacion),
    repositorio.distribucionDeSitio(sitio.id),
  ])

  const respuesta = listado(filas.map(aPublica), paginacion, total)
  respuesta.resumen = {
    total,
    /// Cinco renglones siempre, aunque alguna estrella no tenga votos.
    distribucion: [5, 4, 3, 2, 1].map((estrellas) => ({
      estrellas,
      total: distribucion.find((d) => d.calificacion === estrellas)?._count._all ?? 0,
    })),
  }
  return respuesta
}

/** Recibe una resena nueva. Queda pendiente de moderacion. */
export async function crear(slug, datos) {
  if (!(await bandera('permitirResenas', true))) {
    throw new ErrorReglaDeNegocio(
      'Las reseñas están desactivadas por ahora. Escríbenos por el formulario de contacto',
      null,
      'RESENAS_DESACTIVADAS',
    )
  }

  const sitio = await exigirIdPorSlug(slug)

  const resena = await repositorio.crear({
    sitioId: sitio.id,
    calificacion: datos.calificacion,
    comentario: datos.comentario,
    nombreVisitante: datos.nombreVisitante,
    correoVisitante: datos.correoVisitante ?? null,
    estado: 'PENDIENTE',
  })

  return {
    id: resena.id,
    estado: resena.estado,
    mensaje: 'Gracias. Tu reseña quedó registrada y se publicará cuando la revisemos',
  }
}

/** Reexportada para el panel: moderar una resena obliga a recalcular. */
export const recalcularCalificacion = repositorio.recalcularCalificacion
