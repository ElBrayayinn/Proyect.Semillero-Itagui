/**
 * Seed del portal. Deja la base lista para desarrollo con datos reales de
 * Itagui: catalogos, inventario, agenda de agosto de 2026, recorridos, tramites
 * en distintos estados y las cuentas de los cuatro roles.
 *
 *   npm run seed
 *
 * Es idempotente: se puede volver a ejecutar y actualiza en vez de duplicar.
 */

import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'
import crypto from 'node:crypto'

import config from '../src/config/index.js'
import { CATEGORIAS, IMAGENES, COLECCIONES } from './datos/catalogos.js'
import { SITIOS } from './datos/sitios.js'
import { RECORRIDOS } from './datos/recorridos.js'
import { EVENTOS } from './datos/eventos.js'
import { CONOCE, PORTADA, PIE_DE_PAGINA, CONFIGURACION, PLANTILLAS_RESPUESTA } from './datos/contenido.js'
import { USUARIOS, SOLICITUDES, PQRS, RESENAS, SUSCRIPTORES } from './datos/tramites.js'
import {
  desdeHoraLocal,
  hoyUTC,
  sumarDias,
  isoDeDiaUTC,
  partesLocales,
} from '../src/shared/utils/fechas.js'
import { calcularFechaLimite, plazoPqrs, PLAZO_SOLICITUD } from '../src/shared/utils/dias-habiles.js'
import { componerRadicado, SERIE_PQRS, SERIE_SOLICITUD } from '../src/shared/utils/radicados.js'

const prisma = new PrismaClient()

/** Prefijo publico de las fotografias. Al pasar a S3 solo cambia esto. */
const PREFIJO_MEDIA = '/assets'

const paso = (texto) => console.log(`  · ${texto}`)

// ---------------------------------------------------------------------------

async function sembrarCategorias() {
  const mapa = new Map()
  for (const c of CATEGORIAS) {
    const fila = await prisma.categoria.upsert({
      where: { slug: c.slug },
      update: { ...c, tipo: 'SITIO' },
      create: { ...c, tipo: 'SITIO' },
    })
    mapa.set(c.slug, fila.id)
  }
  paso(`${mapa.size} categorías`)
  return mapa
}

async function sembrarMedia(usuarioId) {
  const mapa = new Map()
  for (const img of IMAGENES) {
    // Las fotos reales (Wikimedia) traen su propia URL y licencia; el resto
    // del banco son ilustraciones locales servidas desde `/assets`.
    const datos = {
      url: img.esUrlExterna ? img.archivo : `${PREFIJO_MEDIA}/${img.archivo}`,
      urlMiniatura: img.esUrlExterna ? img.archivo : `${PREFIJO_MEDIA}/${img.archivo.replace(/\.png$/, '-b.png')}`,
      nombreArchivo: img.archivo,
      mimeType: img.mimeType ?? 'image/png',
      tamanoBytes: 480_000,
      ancho: 1600,
      alto: 1067,
      tipo: 'FOTOGRAFIA',
      textoAlternativo: img.alt,
      categoriaGaleria: img.categoria,
      credito: img.credito ?? 'Archivo de la Alcaldía de Itagüí',
      anio: img.anio ?? 2026,
      esKitPrensa: img.esKitPrensa ?? true,
      subidoPorId: usuarioId,
    }
    const existente = await prisma.media.findFirst({ where: { nombreArchivo: img.archivo } })
    const fila = existente
      ? await prisma.media.update({ where: { id: existente.id }, data: datos })
      : await prisma.media.create({ data: datos })
    mapa.set(img.archivo, fila.id)
  }
  paso(`${mapa.size} fotografías en el banco de imágenes`)

  for (const col of COLECCIONES) {
    const existente = await prisma.coleccion.findFirst({ where: { nombre: col.nombre } })
    const datos = {
      nombre: col.nombre,
      descripcion: col.descripcion,
      portadaMediaId: mapa.get(col.portada) ?? null,
    }
    if (existente) await prisma.coleccion.update({ where: { id: existente.id }, data: datos })
    else await prisma.coleccion.create({ data: datos })
  }
  paso(`${COLECCIONES.length} colecciones`)

  return mapa
}

async function sembrarUsuarios() {
  const mapa = new Map()
  for (const u of USUARIOS) {
    const correo = u.esAdminInicial ? config.admin.correo : u.correo
    const contrasena = u.esAdminInicial ? config.admin.contrasena : u.contrasena
    const nombreCompleto = u.esAdminInicial ? config.admin.nombre : u.nombreCompleto

    const fila = await prisma.usuario.upsert({
      where: { correo },
      update: { nombreCompleto, rol: u.rol, dependencia: u.dependencia, activo: true },
      create: {
        correo,
        nombreCompleto,
        rol: u.rol,
        dependencia: u.dependencia,
        activo: true,
        hashContrasena: await bcrypt.hash(contrasena, 12),
      },
    })
    mapa.set(correo, fila.id)
  }
  paso(`${mapa.size} usuarios (ADMIN, 2 EDITOR, VERIFICADOR, CONSULTA)`)
  return mapa
}

async function sembrarSitios(catIds, mediaIds, autorId) {
  const mapa = new Map()
  for (const s of SITIOS) {
    const datos = {
      nombre: s.nombre,
      entradilla: s.entradilla,
      descripcionLarga: s.descripcionLarga ?? null,
      categoriaId: catIds.get(s.categoria),
      comuna: s.comuna,
      direccion: s.direccion,
      latitud: s.latitud,
      longitud: s.longitud,
      duracionSugerida: s.duracionSugerida ?? null,
      telefono: s.telefono ?? null,
      correo: s.correo ?? null,
      sitioWeb: s.sitioWeb ?? null,
      redes: s.redes ?? null,
      horarios: s.horarios ?? null,
      tarifas: s.tarifas ?? null,
      entradaLibre: Boolean(s.entradaLibre),
      servicios: s.servicios ?? null,
      atributos: s.atributos ?? null,
      imagenPortadaId: mediaIds.get(s.portada) ?? null,
      destacado: Boolean(s.destacado),
      estado: 'PUBLICADO',
      visibleDesde: new Date(),
      autorId,
      calificacionPromedio: s.calificacionPromedio ?? 0,
      totalResenas: s.totalResenas ?? 0,
      totalVisitas: s.totalVisitas ?? 0,
      seoTitulo: s.seoTitulo ?? null,
      seoDescripcion: s.seoDescripcion ?? null,
    }

    const fila = await prisma.sitio.upsert({
      where: { slug: s.slug },
      update: datos,
      create: { slug: s.slug, ...datos },
    })
    mapa.set(s.slug, fila.id)

    // Galeria: se reescribe entera para mantener el orden declarado.
    await prisma.sitioMedia.deleteMany({ where: { sitioId: fila.id } })
    await prisma.sitioMedia.createMany({
      data: (s.galeria ?? [])
        .map((archivo, orden) => ({ sitioId: fila.id, mediaId: mediaIds.get(archivo), orden }))
        .filter((r) => r.mediaId),
    })

    // Version 1: instantanea inicial para que el historial no nazca vacio.
    await prisma.sitioVersion.upsert({
      where: { sitioId_version: { sitioId: fila.id, version: 1 } },
      update: {},
      create: {
        sitioId: fila.id,
        version: 1,
        contenido: datos,
        autorId,
        resumenCambio: 'Carga inicial del inventario',
      },
    })
  }
  paso(`${mapa.size} sitios publicados, con galería y versión inicial`)
  return mapa
}

async function sembrarRecorridos(sitioIds, mediaIds) {
  let paradas = 0
  for (const r of RECORRIDOS) {
    const tiempoEnSitios = r.paradas.reduce((t, p) => t + p.estancia, 0)
    const datos = {
      nombre: r.nombre,
      descripcion: r.descripcion,
      imagenPortadaId: mediaIds.get(r.portada) ?? null,
      tipo: r.tipo,
      dificultad: r.dificultad,
      duracionDeclaradaMinutos: r.duracionDeclaradaMinutos,
      tiempoEnSitiosMinutos: tiempoEnSitios,
      ofreceGuia: Boolean(r.ofreceGuia),
      guiaDias: r.guiaDias ?? null,
      guiaHora: r.guiaHora ?? null,
      guiaCupoMaximo: r.guiaCupoMaximo ?? null,
      estado: 'PUBLICADO',
      destacado: Boolean(r.destacado),
      seoTitulo: r.seoTitulo ?? null,
      seoDescripcion: r.seoDescripcion ?? null,
    }

    const fila = await prisma.recorrido.upsert({
      where: { slug: r.slug },
      update: datos,
      create: { slug: r.slug, ...datos },
    })

    await prisma.recorridoParada.deleteMany({ where: { recorridoId: fila.id } })
    const filas = r.paradas
      .map((p, i) => ({
        recorridoId: fila.id,
        sitioId: sitioIds.get(p.sitio),
        orden: i + 1,
        tiempoEstanciaMinutos: p.estancia,
        notas: p.notas ?? null,
      }))
      .filter((p) => p.sitioId)
    await prisma.recorridoParada.createMany({ data: filas })
    paradas += filas.length
  }
  paso(`${RECORRIDOS.length} recorridos con ${paradas} paradas`)
}

async function sembrarEventos(sitioIds, mediaIds) {
  for (const e of EVENTOS) {
    const datos = {
      titulo: e.titulo,
      descripcion: e.descripcion ?? null,
      imagenPortadaId: mediaIds.get(e.portada) ?? null,
      fecha: desdeHoraLocal(e.fecha, e.horaInicio ?? '00:00'),
      horaInicio: e.horaInicio ?? null,
      duracionMinutos: e.duracionMinutos ?? null,
      todoElDia: !e.horaInicio,
      sitioId: sitioIds.get(e.sitio) ?? null,
      lugarTexto: e.lugarTexto ?? null,
      direccionTexto: e.direccionTexto ?? null,
      categoriaEvento: e.categoriaEvento,
      entradaLibre: e.entradaLibre ?? true,
      costo: e.costo ?? null,
      aforo: e.aforo ?? null,
      requiereInscripcion: Boolean(e.requiereInscripcion),
      urlInscripcion: e.urlInscripcion ?? null,
      publico: e.publico ?? null,
      organizador: e.organizador ?? null,
      programacion: e.programacion ?? null,
      destacadoEnPortada: Boolean(e.destacadoEnPortada),
      enviarAlBoletin: Boolean(e.enviarAlBoletin),
      cierreDeVias: e.cierreDeVias ?? null,
      estado: 'PUBLICADO',
      seoTitulo: e.seoTitulo ?? null,
      seoDescripcion: e.seoDescripcion ?? null,
    }
    await prisma.evento.upsert({
      where: { slug: e.slug },
      update: datos,
      create: { slug: e.slug, ...datos },
    })
  }
  paso(`${EVENTOS.length} eventos de agosto de 2026`)
}

async function sembrarContenido() {
  for (const b of CONOCE) {
    await prisma.contenidoPagina.upsert({
      where: { pagina_bloque_idioma: { pagina: 'conoce', bloque: b.bloque, idioma: 'ES' } },
      update: { orden: b.orden, datos: b.datos },
      create: { pagina: 'conoce', bloque: b.bloque, idioma: 'ES', orden: b.orden, datos: b.datos },
    })
  }
  for (const b of PORTADA) {
    await prisma.contenidoPagina.upsert({
      where: { pagina_bloque_idioma: { pagina: 'portada', bloque: b.bloque, idioma: 'ES' } },
      update: { orden: b.orden, datos: b.datos },
      create: { pagina: 'portada', bloque: b.bloque, idioma: 'ES', orden: b.orden, datos: b.datos },
    })
  }
  for (const b of PIE_DE_PAGINA) {
    await prisma.contenidoPagina.upsert({
      where: { pagina_bloque_idioma: { pagina: 'pie', bloque: b.bloque, idioma: 'ES' } },
      update: { orden: b.orden, datos: b.datos },
      create: { pagina: 'pie', bloque: b.bloque, idioma: 'ES', orden: b.orden, datos: b.datos },
    })
  }
  paso(
    `${CONOCE.length} bloques de «Conoce Itagüí», ${PORTADA.length} de la portada y ${PIE_DE_PAGINA.length} del pie de página`,
  )

  for (const c of CONFIGURACION) {
    await prisma.configuracion.upsert({
      where: { clave: c.clave },
      update: { tipo: c.tipo, descripcion: c.descripcion, publica: c.publica, valor: { valor: c.valor } },
      create: {
        clave: c.clave,
        tipo: c.tipo,
        descripcion: c.descripcion,
        publica: c.publica,
        valor: { valor: c.valor },
      },
    })
  }
  paso(`${CONFIGURACION.length} claves de configuración`)

  for (const p of PLANTILLAS_RESPUESTA) {
    const existente = await prisma.plantillaRespuesta.findFirst({ where: { nombre: p.nombre } })
    const datos = { nombre: p.nombre, cuerpo: p.cuerpo, tipoAplicable: p.tipoAplicable, activa: true }
    if (existente) await prisma.plantillaRespuesta.update({ where: { id: existente.id }, data: datos })
    else await prisma.plantillaRespuesta.create({ data: datos })
  }
  paso(`${PLANTILLAS_RESPUESTA.length} plantillas de respuesta a PQRS`)
}

/**
 * Una marca de dia en un instante creible: los tramites se radican en horario
 * de oficina, no a la medianoche UTC. Sin esto, una radicacion del 29 de julio
 * se leeria en Colombia como del 28.
 */
const enHorarioDeOficina = (marcaDia, hora = '09:20') =>
  desdeHoraLocal(isoDeDiaUTC(marcaDia), hora)

async function sembrarSolicitudes(catIds, mediaIds, usuarioIds) {
  const hoy = hoyUTC()
  let n = 0

  for (const s of SOLICITUDES) {
    n += 1
    const radicacion = enHorarioDeOficina(sumarDias(hoy, s.diasDesdeHoy))
    const radicado = componerRadicado(SERIE_SOLICITUD, partesLocales(radicacion).anio, n)

    const datos = {
      nombreSitio: s.nombreSitio,
      categoriaId: catIds.get(s.categoria),
      entradilla: s.entradilla,
      direccion: s.direccion,
      comuna: s.comuna ?? null,
      telefono: s.telefono,
      correo: s.correo,
      horarioTexto: s.horarioTexto ?? null,
      sitioWebORed: s.sitioWebORed ?? null,
      solicitanteNombre: s.solicitanteNombre,
      solicitanteRol: s.solicitanteRol ?? null,
      solicitanteDocumento: s.solicitanteDocumento ?? null,
      rnt: s.rnt ?? null,
      estado: s.estado,
      asignadoAId: s.asignadoA ? usuarioIds.get(s.asignadoA) : null,
      fechaVisitaAgendada:
        s.visitaEnDias != null ? enHorarioDeOficina(sumarDias(hoy, s.visitaEnDias), '08:00') : null,
      listaVerificacion: s.listaVerificacion ?? null,
      notaVerificacion: s.notaVerificacion ?? null,
      motivoRechazo: s.motivoRechazo ?? null,
      aceptaTratamientoDatos: true,
      fechaTratamientoDatos: radicacion,
      fechaRadicacion: radicacion,
      fechaLimite: calcularFechaLimite(radicacion, PLAZO_SOLICITUD),
      fechaResolucion:
        s.resolucionEnDias != null ? enHorarioDeOficina(sumarDias(hoy, s.resolucionEnDias), '16:30') : null,
    }

    const fila = await prisma.solicitudRegistro.upsert({
      where: { radicado },
      update: datos,
      create: { radicado, ...datos },
    })

    await prisma.solicitudMedia.deleteMany({ where: { solicitudId: fila.id } })
    await prisma.solicitudMedia.createMany({
      data: (s.fotos ?? [])
        .map((archivo, orden) => ({ solicitudId: fila.id, mediaId: mediaIds.get(archivo), orden }))
        .filter((r) => r.mediaId),
    })
  }
  paso(`${SOLICITUDES.length} solicitudes de registro con radicado y plazo`)
}

async function sembrarPqrs(sitioIds, usuarioIds) {
  const hoy = hoyUTC()
  let n = 0

  for (const p of PQRS) {
    n += 1
    const radicacion = enHorarioDeOficina(sumarDias(hoy, p.diasDesdeHoy), '10:45')
    const radicado = componerRadicado(SERIE_PQRS, partesLocales(radicacion).anio, n)
    const plazo = plazoPqrs(p.tipo, p.subtipo ?? null)

    const datos = {
      tipo: p.tipo,
      subtipo: p.subtipo ?? null,
      nombreCompleto: p.nombreCompleto,
      documento: p.documento ?? null,
      correo: p.correo,
      telefono: p.telefono ?? null,
      asunto: p.asunto,
      descripcion: p.descripcion,
      sitioRelacionadoId: p.sitioRelacionado ? sitioIds.get(p.sitioRelacionado) : null,
      estado: p.estado,
      asignadoAId: p.asignadoA ? usuarioIds.get(p.asignadoA) : null,
      respuesta: p.respuesta ?? null,
      respondidoPorId: p.respondidoPor ? usuarioIds.get(p.respondidoPor) : null,
      fechaRespuesta:
        p.respuestaEnDias != null ? enHorarioDeOficina(sumarDias(hoy, p.respuestaEnDias), '15:10') : null,
      dependenciaTraslado: p.dependenciaTraslado ?? null,
      aceptaTratamientoDatos: true,
      fechaTratamientoDatos: radicacion,
      fechaRadicacion: radicacion,
      fechaLimite: calcularFechaLimite(radicacion, plazo),
    }

    await prisma.pqrs.upsert({ where: { radicado }, update: datos, create: { radicado, ...datos } })
  }
  paso(`${PQRS.length} PQRS con plazos de 10, 15 y 30 días hábiles`)
}

async function sembrarResenas(sitioIds, moderadorId) {
  await prisma.resena.deleteMany({})
  await prisma.resena.createMany({
    data: RESENAS.map((r) => ({
      sitioId: sitioIds.get(r.sitio),
      calificacion: r.calificacion,
      comentario: r.comentario,
      nombreVisitante: r.nombre,
      estado: r.estado,
      moderadaPorId: r.estado === 'APROBADA' ? moderadorId : null,
    })).filter((r) => r.sitioId),
  })
  paso(`${RESENAS.length} reseñas (${RESENAS.filter((r) => r.estado === 'PENDIENTE').length} pendientes de moderar)`)
}

async function sembrarBoletin() {
  for (const correo of SUSCRIPTORES) {
    await prisma.suscriptorBoletin.upsert({
      where: { correo },
      update: {},
      create: { correo, tokenBaja: crypto.randomBytes(24).toString('hex') },
    })
  }
  paso(`${SUSCRIPTORES.length} suscriptores del boletín`)
}

/** Analitica sintetica de los ultimos 90 dias, para que el panel no salga vacio. */
async function sembrarAnalitica(sitioIds) {
  await prisma.eventoAnalitica.deleteMany({})

  const slugs = [...sitioIds.keys()]
  const terminos = [
    'ditaires', 'parque', 'iglesia', 'que hacer en itagui', 'restaurantes',
    'festival de las flores', 'mirador', 'hoteles', 'agenda', 'mapa',
  ]
  const sinResultado = ['teleferico', 'zoologico', 'playa', 'termales', 'museo de arte moderno']
  const dispositivos = ['MOVIL', 'MOVIL', 'MOVIL', 'ESCRITORIO', 'TABLETA']
  const ciudades = ['Itagüí', 'Medellín', 'Envigado', 'Sabaneta', 'Bogotá', 'Cali', 'Bello']

  const filas = []
  const ahora = Date.now()
  const azar = (n) => Math.floor(Math.random() * n)

  for (let dia = 0; dia < 90; dia += 1) {
    const base = ahora - dia * 86400000
    // Mas trafico los fines de semana, como en el trafico real del portal.
    const finDeSemana = [0, 6].includes(new Date(base).getDay())
    const visitas = (finDeSemana ? 60 : 30) + azar(25)

    for (let i = 0; i < visitas; i += 1) {
      const cuando = new Date(base - azar(86400000))
      filas.push({
        tipo: 'VISTA_SITIO',
        entidadId: sitioIds.get(slugs[azar(slugs.length)]),
        sesionId: crypto.randomBytes(8).toString('hex'),
        dispositivo: dispositivos[azar(dispositivos.length)],
        procedencia: ciudades[azar(ciudades.length)],
        duracionSegundos: 20 + azar(240),
        fecha: cuando,
      })
    }
    for (let i = 0; i < 8 + azar(10); i += 1) {
      filas.push({
        tipo: 'BUSQUEDA',
        termino: terminos[azar(terminos.length)],
        sesionId: crypto.randomBytes(8).toString('hex'),
        dispositivo: dispositivos[azar(dispositivos.length)],
        fecha: new Date(base - azar(86400000)),
      })
    }
    if (azar(3) === 0) {
      filas.push({
        tipo: 'BUSQUEDA_SIN_RESULTADO',
        termino: sinResultado[azar(sinResultado.length)],
        sesionId: crypto.randomBytes(8).toString('hex'),
        fecha: new Date(base - azar(86400000)),
      })
    }
  }

  // En lotes: son varios miles de filas.
  for (let i = 0; i < filas.length; i += 1000) {
    await prisma.eventoAnalitica.createMany({ data: filas.slice(i, i + 1000) })
  }
  paso(`${filas.length} eventos de analítica de los últimos 90 días`)
}

// ---------------------------------------------------------------------------

async function main() {
  console.log('\nSembrando la base de Turismo Itagüí\n')

  const usuarioIds = await sembrarUsuarios()
  const adminId = usuarioIds.get(config.admin.correo)
  const editorId = usuarioIds.get('paula.restrepo@itagui.gov.co')

  const catIds = await sembrarCategorias()
  const mediaIds = await sembrarMedia(adminId)
  const sitioIds = await sembrarSitios(catIds, mediaIds, editorId ?? adminId)

  await sembrarRecorridos(sitioIds, mediaIds)
  await sembrarEventos(sitioIds, mediaIds)
  await sembrarContenido()
  await sembrarSolicitudes(catIds, mediaIds, usuarioIds)
  await sembrarPqrs(sitioIds, usuarioIds)
  await sembrarResenas(sitioIds, editorId ?? adminId)
  await sembrarBoletin()
  await sembrarAnalitica(sitioIds)

  console.log(`\nListo. Entra al panel con ${config.admin.correo}\n`)
}

main()
  .catch((e) => {
    console.error('\nEl seed falló:\n', e)
    process.exitCode = 1
  })
  .finally(() => prisma.$disconnect())
