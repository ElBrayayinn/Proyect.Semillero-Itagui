/**
 * Editor de fichas del inventario.
 *
 * Reglas del diseno que este service hace cumplir:
 *
 *  · **Cada guardado crea una version.** El historial permite ver quien cambio
 *    que y restaurar. Restaurar no borra nada: crea una version nueva con el
 *    contenido de la antigua, para que el historial siga siendo un relato
 *    completo y no una linea de tiempo con agujeros.
 *  · **Publicar es otra capacidad.** Editar y publicar no son lo mismo:
 *    guardar exige `sitios.escribir`, cambiar el estado exige
 *    `sitios.publicar`. Por eso el cambio de estado tiene su propio endpoint.
 *  · **No se publica una ficha a medias.** Por debajo de 60 puntos de calidad
 *    la publicacion se rechaza diciendo que falta.
 */

import { ErrorNoEncontrado, ErrorReglaDeNegocio } from '../../shared/errors/index.js'
import { paginacionDe, listado, aNumero } from '../../shared/utils/respuestas.js'
import { exigir } from '../../shared/lib/permisos.js'
import { registrarDesde, calcularCambios } from '../../shared/lib/auditoria.js'
import { slugUnico, aSlug } from '../../shared/lib/slug.js'
import { exigirPorSlugOId } from '../categorias/categorias.service.js'
import prisma from '../../shared/lib/prisma.js'
import * as repositorio from './sitios.admin.repository.js'
import { evaluar } from './sitios.calidad.js'
import { invalidar as invalidarSitemap } from '../seo/seo.service.js'

/** Calidad minima para que una ficha salga al portal. */
export const CALIDAD_MINIMA_PUBLICAR = 60

/** Nombre legible de los campos, para redactar el resumen del cambio. */
const NOMBRES = {
  nombre: 'nombre',
  entradilla: 'entradilla',
  descripcionLarga: 'descripción',
  horarios: 'horarios',
  tarifas: 'tarifas',
  servicios: 'servicios',
  atributos: 'datos de categoría',
  galeria: 'galería',
  imagenPortadaId: 'portada',
  telefono: 'teléfono',
  correo: 'correo',
  sitioWeb: 'sitio web',
  redes: 'redes sociales',
  direccion: 'dirección',
  latitud: 'ubicación',
  longitud: 'ubicación',
  comuna: 'comuna',
  categoriaId: 'categoría',
  seoTitulo: 'SEO',
  seoDescripcion: 'SEO',
  destacado: 'destacado',
  slug: 'URL amigable',
  duracionSugerida: 'duración sugerida',
  entradaLibre: 'entrada libre',
}

/**
 * Redacta el resumen del cambio a partir de lo que se toco: «horarios y 4
 * fotos nuevas» dice mucho mas en el historial que «actualizado».
 */
export function resumirCambio(antes, despues) {
  const tocados = new Set()

  for (const clave of Object.keys(despues)) {
    if (clave === 'resumenCambio') continue
    if (JSON.stringify(antes?.[clave]) === JSON.stringify(despues[clave])) continue
    tocados.add(NOMBRES[clave] ?? clave)
  }

  if (!tocados.size) return 'Sin cambios'

  const lista = [...tocados]
  if (lista.length === 1) return mayuscula(lista[0])
  const ultimo = lista.pop()
  return mayuscula(`${lista.join(', ')} y ${ultimo}`)
}

const mayuscula = (texto) => texto.charAt(0).toUpperCase() + texto.slice(1)

function aFila(sitio) {
  return {
    id: sitio.id,
    slug: sitio.slug,
    nombre: sitio.nombre,
    estado: sitio.estado,
    categoria: sitio.categoria,
    comuna: sitio.comuna,
    destacado: sitio.destacado,
    version: sitio.version,
    calificacion: aNumero(sitio.calificacionPromedio),
    totalResenas: sitio.totalResenas,
    totalVisitas: sitio.totalVisitas,
    totalFotos: sitio._count?.galeria ?? sitio.galeria?.length ?? 0,
    traducido: (sitio._count?.traducciones ?? sitio.traducciones?.length ?? 0) > 0,
    actualizadoEl: sitio.fechaActualizacion,
    autor: sitio.autor,
    imagen: sitio.imagenPortada
      ? {
          url: sitio.imagenPortada.url,
          miniatura: sitio.imagenPortada.urlMiniatura ?? sitio.imagenPortada.url,
          alt: sitio.imagenPortada.textoAlternativo,
        }
      : null,
  }
}

/** Ficha completa para el editor, con su calidad ya calculada. */
function aFicha(sitio) {
  return {
    ...aFila(sitio),
    entradilla: sitio.entradilla,
    descripcionLarga: sitio.descripcionLarga,
    categoriaId: sitio.categoriaId,
    direccion: sitio.direccion,
    latitud: aNumero(sitio.latitud),
    longitud: aNumero(sitio.longitud),
    duracionSugerida: sitio.duracionSugerida,
    telefono: sitio.telefono,
    correo: sitio.correo,
    sitioWeb: sitio.sitioWeb,
    redes: sitio.redes,
    horarios: sitio.horarios ?? [],
    tarifas: sitio.tarifas ?? [],
    entradaLibre: sitio.entradaLibre,
    servicios: sitio.servicios ?? {},
    atributos: sitio.atributos ?? {},
    imagenPortadaId: sitio.imagenPortadaId,
    seoTitulo: sitio.seoTitulo,
    seoDescripcion: sitio.seoDescripcion,
    visibleDesde: sitio.visibleDesde,
    galeria: sitio.galeria.map((g) => ({
      id: g.media.id,
      url: g.media.url,
      miniatura: g.media.urlMiniatura ?? g.media.url,
      alt: g.media.textoAlternativo,
      orden: g.orden,
    })),
    traducciones: sitio.traducciones,
    calidad: evaluar(sitio),
  }
}

export async function listar(usuario, consulta) {
  exigir(usuario, 'panel.ver')
  const paginacion = paginacionDe(consulta)

  const { filas, total } = await repositorio.listar(
    {
      estado: consulta.estado,
      categoriaId: consulta.categoriaId,
      comuna: consulta.comuna,
      destacado: consulta.destacado,
      sinTraducir: consulta.sinTraducir,
      texto: consulta.q,
      orden: consulta.orden,
    },
    paginacion,
  )

  const respuesta = listado(filas.map(aFila), paginacion, total)
  const [estados, traduccion] = await Promise.all([
    repositorio.contarPorEstado(),
    repositorio.cobertura(),
  ])

  respuesta.conteos = Object.fromEntries(estados.map((e) => [e.estado, e._count.estado]))
  respuesta.traduccion = {
    ...traduccion,
    porcentaje: traduccion.total ? Math.round((traduccion.traducidos / traduccion.total) * 100) : 0,
  }
  return respuesta
}

async function exigirSitio(id) {
  const sitio = await repositorio.porId(id)
  if (!sitio) throw new ErrorNoEncontrado('No encontramos esa ficha')
  return sitio
}

export async function detalle(usuario, id) {
  exigir(usuario, 'panel.ver')
  return aFicha(await exigirSitio(id))
}

/** Crea una ficha. Nace siempre en BORRADOR. */
export async function crear(usuario, datos, req) {
  exigir(usuario, 'sitios.escribir')
  await exigirPorSlugOId(datos.categoriaId)

  const slug = await slugUnico(prisma.sitio, datos.slug ? aSlug(datos.slug) : datos.nombre)
  const { galeria, resumenCambio, ...campos } = datos

  const sitio = await repositorio.guardarConVersion({
    datos: { ...campos, slug, estado: 'BORRADOR' },
    galeria,
    autorId: usuario.id,
    resumenCambio: resumenCambio ?? 'Ficha creada',
  })

  await registrarDesde(req, {
    accion: 'crear',
    entidad: 'sitio',
    entidadId: sitio.id,
    cambios: { despues: { nombre: sitio.nombre, slug: sitio.slug } },
  })

  return aFicha(sitio)
}

/** Guarda cambios y crea la versión correspondiente. */
export async function actualizar(usuario, id, datos, req) {
  exigir(usuario, 'sitios.escribir')
  const anterior = await exigirSitio(id)

  if (datos.categoriaId) await exigirPorSlugOId(datos.categoriaId)

  const { galeria, resumenCambio, slug, ...campos } = datos

  // La URL amigable es editable, pero sigue teniendo que ser unica: si el
  // editor la repite, se le anade sufijo en vez de reventar con un 409.
  const nuevoSlug = slug ? await slugUnico(prisma.sitio, aSlug(slug), id) : undefined

  const comparables = {
    ...campos,
    ...(nuevoSlug ? { slug: nuevoSlug } : {}),
    ...(galeria ? { galeria } : {}),
  }
  const antes = {
    ...repositorio.instantanea(anterior),
  }

  const sitio = await repositorio.guardarConVersion({
    id,
    datos: { ...campos, ...(nuevoSlug ? { slug: nuevoSlug } : {}) },
    galeria,
    autorId: usuario.id,
    resumenCambio: resumenCambio ?? resumirCambio(antes, comparables),
  })

  await registrarDesde(req, {
    accion: 'actualizar',
    entidad: 'sitio',
    entidadId: id,
    cambios: calcularCambios(antes, repositorio.instantanea(sitio)),
  })

  return aFicha(sitio)
}

/**
 * Cambia el estado de publicacion.
 *
 * Es la unica puerta para publicar, y exige `sitios.publicar`. Publicar una
 * ficha incompleta no se rechaza por capricho: lo que sale al portal es la
 * cara del municipio.
 */
export async function cambiarEstado(usuario, id, { estado, visibleDesde }, req) {
  exigir(usuario, 'sitios.publicar')
  const sitio = await exigirSitio(id)

  if (estado === sitio.estado) {
    return { ...aFila(sitio), mensaje: `La ficha ya estaba en ${estado.toLowerCase()}` }
  }

  if (estado === 'PUBLICADO') {
    const calidad = evaluar(sitio)
    if (calidad.puntaje < CALIDAD_MINIMA_PUBLICAR) {
      throw new ErrorReglaDeNegocio(
        `La ficha está al ${calidad.puntaje} % y no se puede publicar por debajo del ${CALIDAD_MINIMA_PUBLICAR} %`,
        { calidad: calidad.faltantes.slice(0, 3).map((f) => f.texto) },
        'FICHA_INCOMPLETA',
      )
    }
  }

  const actualizado = await repositorio.cambiarEstado(id, estado, {
    visibleDesde: visibleDesde ?? (estado === 'PUBLICADO' ? new Date() : sitio.visibleDesde),
  })

  /// Publicar o despublicar cambia lo que los buscadores deben ver: el mapa del
  /// sitio no puede esperar a que venza su cache.
  invalidarSitemap()

  await registrarDesde(req, {
    accion: estado === 'PUBLICADO' ? 'publicar' : 'cambiar-estado',
    entidad: 'sitio',
    entidadId: id,
    cambios: { antes: { estado: sitio.estado }, despues: { estado } },
  })

  const mensajes = {
    PUBLICADO: 'La ficha ya está publicada en el portal',
    BORRADOR: 'La ficha volvió a borrador y dejó de verse en el portal',
    EN_REVISION: 'La ficha quedó en revisión',
    ARCHIVADO: 'La ficha quedó archivada',
  }

  return { ...aFila(actualizado), mensaje: mensajes[estado] }
}

/** Historial de versiones. */
export async function versiones(usuario, id) {
  exigir(usuario, 'panel.ver')
  await exigirSitio(id)
  return { datos: await repositorio.versiones(id) }
}

/**
 * Restaura una version anterior.
 *
 * No se pisa el historial: se guarda el contenido antiguo como una version
 * nueva. Asi queda registrado que alguien restauro, cuando y desde donde.
 */
export async function restaurar(usuario, id, numeroVersion, req) {
  exigir(usuario, 'sitios.escribir')
  const sitio = await exigirSitio(id)

  const version = await repositorio.version(id, numeroVersion)
  if (!version) throw new ErrorNoEncontrado(`La ficha no tiene una versión ${numeroVersion}`)

  const { galeria, estado, ...contenido } = version.contenido

  const restaurado = await repositorio.guardarConVersion({
    id,
    /// El estado no se restaura: una ficha publicada no vuelve a borrador por
    /// recuperar un texto viejo.
    datos: contenido,
    galeria,
    autorId: usuario.id,
    resumenCambio: `Restaurada la versión ${numeroVersion}`,
  })

  await registrarDesde(req, {
    accion: 'restaurar-version',
    entidad: 'sitio',
    entidadId: id,
    cambios: { antes: { version: sitio.version }, despues: { version: restaurado.version, desde: numeroVersion } },
  })

  return { ...aFicha(restaurado), mensaje: `Restauramos la versión ${numeroVersion}` }
}

/** Calidad de la ficha: porcentaje y lista de pendientes. */
export async function calidad(usuario, id) {
  exigir(usuario, 'panel.ver')
  const sitio = await exigirSitio(id)

  return {
    sitio: { id: sitio.id, slug: sitio.slug, nombre: sitio.nombre, estado: sitio.estado },
    ...evaluar(sitio),
    minimoParaPublicar: CALIDAD_MINIMA_PUBLICAR,
  }
}

/** Guarda la traducción al inglés de la ficha. */
export async function guardarTraduccion(usuario, id, datos, req) {
  exigir(usuario, 'sitios.traducir')
  await exigirSitio(id)

  const { idioma, ...contenido } = datos
  const traduccion = await repositorio.guardarTraduccion(id, idioma, contenido)

  await registrarDesde(req, {
    accion: 'traducir',
    entidad: 'sitio',
    entidadId: id,
    cambios: { despues: { idioma } },
  })

  return traduccion
}

/**
 * Elimina una ficha.
 *
 * Solo si nunca se publico: lo que ya estuvo en el portal se archiva, no se
 * borra. Puede haber enlaces, capturas y referencias a esa URL.
 */
export async function eliminar(usuario, id, req) {
  exigir(usuario, 'sitios.publicar')
  const sitio = await exigirSitio(id)

  if (sitio.estado === 'PUBLICADO') {
    throw new ErrorReglaDeNegocio(
      'Una ficha publicada no se elimina: archívala para que deje de verse sin romper los enlaces',
      null,
      'FICHA_PUBLICADA',
    )
  }

  await repositorio.eliminar(id)
  await registrarDesde(req, {
    accion: 'eliminar',
    entidad: 'sitio',
    entidadId: id,
    cambios: { antes: { nombre: sitio.nombre, slug: sitio.slug } },
  })

  return { eliminado: true, mensaje: `Se eliminó la ficha «${sitio.nombre}»` }
}
