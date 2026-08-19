/**
 * Acceso a datos de las solicitudes de registro.
 *
 * El radicado se asigna dentro de la misma transaccion que crea la fila y con
 * un `SELECT ... FOR UPDATE` sobre el consecutivo del ano: dos comercios que
 * radiquen en el mismo segundo no pueden recibir el mismo numero.
 */

import prisma from '../../shared/lib/prisma.js'
import { generarRadicado, SERIE_SOLICITUD } from '../../shared/utils/radicados.js'
import { crearBorradorDesdeSolicitud } from '../sitios/sitios.repository.js'

/** Columnas de la fila de la bandeja del panel. */
const SELECCION_BANDEJA = {
  id: true,
  radicado: true,
  nombreSitio: true,
  comuna: true,
  direccion: true,
  estado: true,
  fechaRadicacion: true,
  fechaLimite: true,
  fechaVisitaAgendada: true,
  solicitanteNombre: true,
  correo: true,
  telefono: true,
  categoria: { select: { slug: true, nombre: true, icono: true, color: true } },
  asignadoA: { select: { id: true, nombreCompleto: true } },
  _count: { select: { fotos: true } },
}

const CON_TODO = {
  categoria: { select: { id: true, slug: true, nombre: true, icono: true, color: true } },
  asignadoA: { select: { id: true, nombreCompleto: true, correo: true } },
  fotos: {
    orderBy: { orden: 'asc' },
    select: { orden: true, media: { select: { id: true, url: true, urlMiniatura: true, nombreArchivo: true } } },
  },
  camaraComercioMedia: { select: { id: true, url: true, nombreArchivo: true, tamanoBytes: true } },
  autorizacionImagenesMedia: { select: { id: true, url: true, nombreArchivo: true, tamanoBytes: true } },
  sitioCreado: { select: { id: true, slug: true, nombre: true, estado: true } },
}

/**
 * Radica una solicitud: crea los archivos, pide el consecutivo y guarda todo
 * en una sola transaccion.
 *
 * @param {object} datos Campos ya validados.
 * @param {{fotos:Array, camaraComercio:object|null, autorizacion:object|null}} archivos
 *        Filas de `media` ya procesadas.
 */
export function crear(datos, archivos) {
  return prisma.$transaction(async (tx) => {
    const radicado = await generarRadicado(tx, SERIE_SOLICITUD)

    const camara = archivos.camaraComercio
      ? await tx.media.create({ data: archivos.camaraComercio })
      : null
    const autorizacion = archivos.autorizacion
      ? await tx.media.create({ data: archivos.autorizacion })
      : null

    return tx.solicitudRegistro.create({
      data: {
        ...datos,
        radicado,
        camaraComercioMediaId: camara?.id ?? null,
        autorizacionImagenesMediaId: autorizacion?.id ?? null,
        fotos: {
          create: archivos.fotos.map((media, orden) => ({ orden, media: { create: media } })),
        },
      },
      include: CON_TODO,
    })
  })
}

export const porRadicado = (radicado) =>
  prisma.solicitudRegistro.findUnique({ where: { radicado }, include: CON_TODO })

export const porId = (id) => prisma.solicitudRegistro.findUnique({ where: { id }, include: CON_TODO })

/** Bandeja del panel, con sus filtros. */
export async function listar(filtros, { salto, limite }) {
  const donde = {}
  if (filtros.estado) donde.estado = filtros.estado
  if (filtros.categoriaId) donde.categoriaId = filtros.categoriaId
  if (filtros.asignadoAId) donde.asignadoAId = filtros.asignadoAId
  if (filtros.sinAsignar) donde.asignadoAId = null
  if (filtros.texto) {
    donde.OR = [
      { radicado: { contains: filtros.texto } },
      { nombreSitio: { contains: filtros.texto } },
      { solicitanteNombre: { contains: filtros.texto } },
    ]
  }
  // «Por vencer»: sigue abierta y su plazo ya paso o esta por pasar.
  if (filtros.hasta) {
    donde.fechaLimite = { lte: filtros.hasta }
    donde.estado = filtros.estado ?? { in: ['NUEVA', 'EN_VERIFICACION', 'CORRECCION_SOLICITADA'] }
  }

  const [filas, total] = await prisma.$transaction([
    prisma.solicitudRegistro.findMany({
      where: donde,
      select: SELECCION_BANDEJA,
      // Primero lo que sigue abierto —`fechaResolucion` nula, que MySQL ordena
      // antes en ascendente— y dentro de eso lo que vence antes. Ordenar solo
      // por plazo mandaba las recien radicadas detras de todo lo aprobado y
      // rechazado de meses anteriores: una solicitud nueva no aparecia en la
      // primera pagina de la bandeja y parecia no haber llegado nunca.
      orderBy: [{ fechaResolucion: 'asc' }, { fechaLimite: 'asc' }, { fechaRadicacion: 'desc' }],
      skip: salto,
      take: limite,
    }),
    prisma.solicitudRegistro.count({ where: donde }),
  ])

  return { filas, total }
}

export const actualizar = (id, datos) =>
  prisma.solicitudRegistro.update({ where: { id }, data: datos, include: CON_TODO })

/** Cuantas hay en cada estado: las tarjetas del resumen del panel. */
export const contarPorEstado = () =>
  prisma.solicitudRegistro.groupBy({
    by: ['estado'],
    _count: { estado: true },
    orderBy: { estado: 'asc' },
  })

/** Asignacion en lote desde la bandeja. */
export const asignarLote = (ids, usuarioId) =>
  prisma.solicitudRegistro.updateMany({
    where: { id: { in: ids } },
    data: {
      asignadoAId: usuarioId,
      /// Asignar saca la solicitud de la bandeja de nuevas.
      estado: 'EN_VERIFICACION',
    },
  })

/**
 * Aprueba: crea el sitio en BORRADOR con lo declarado y sus fotografias, y
 * enlaza `sitioCreadoId`. Todo en una transaccion, porque una solicitud
 * aprobada sin su sitio deja el tramite en el limbo.
 */
export function aprobar(solicitud, datosSitio) {
  return prisma.$transaction(async (tx) => {
    const sitio = await crearBorradorDesdeSolicitud(tx, datosSitio)

    return tx.solicitudRegistro.update({
      where: { id: solicitud.id },
      data: {
        estado: 'APROBADA',
        sitioCreadoId: sitio.id,
        fechaResolucion: new Date(),
      },
      include: CON_TODO,
    })
  })
}

export { SELECCION_BANDEJA }
