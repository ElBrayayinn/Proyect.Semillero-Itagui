/**
 * Informes y exportaciones.
 *
 * Un informe se declara una vez en `informes.definiciones.js` y sale en tres
 * formatos: XLSX para trabajarlo, PDF para imprimirlo y radicarlo, y CSV para
 * cargarlo en otro sistema. Los tres leen las mismas columnas, así que no
 * pueden desincronizarse.
 *
 * Generar un informe queda en la auditoría. No es paranoia: un informe de PQRS
 * lleva nombres y correos de ciudadanos, y tiene que constar quién lo sacó.
 */

import { ErrorNoEncontrado, ErrorReglaDeNegocio } from '../../shared/errors/index.js'
import { exigir } from '../../shared/lib/permisos.js'
import { registrarDesde } from '../../shared/lib/auditoria.js'
import { formatoLargo, formatoHora, inicioDeHoy, sumarDias, fechaLocalISO } from '../../shared/utils/fechas.js'
import { INFORMES, catalogo } from './informes.definiciones.js'
import { aXlsx } from './informes.xlsx.js'
import { aPdf } from './informes.pdf.js'
import { aCsv } from './informes.csv.js'

/** Formatos que se pueden pedir. */
export const FORMATOS = {
  xlsx: { extension: 'xlsx', mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' },
  pdf: { extension: 'pdf', mime: 'application/pdf' },
  csv: { extension: 'csv', mime: 'text/csv; charset=utf-8' },
}

/** Días que abarca un informe con rango si no se pide otra cosa. */
export const DIAS_POR_DEFECTO = 30

/** El catálogo que pinta el desplegable del panel. */
export function disponibles(usuario) {
  exigir(usuario, 'informes.generar')
  return { datos: catalogo(), formatos: Object.keys(FORMATOS) }
}

/**
 * Carga un informe con sus datos ya resueltos.
 *
 * Devuelve la forma que entienden los tres renderizadores; no sabe nada de
 * XLSX ni de PDF.
 */
export async function cargar(usuario, { informe, desde, hasta }) {
  exigir(usuario, 'informes.generar')

  const definicion = INFORMES[informe]
  if (!definicion) throw new ErrorNoEncontrado(`No existe el informe «${informe}»`)

  const rango = definicion.conRango ? resolverRango(desde, hasta) : null
  const { filas, resumen } = await definicion.cargar(rango ?? {})

  return {
    clave: definicion.clave,
    titulo: definicion.titulo,
    subtitulo: rango
      ? `Del ${formatoLargo(rango.desde)} al ${formatoLargo(rango.hasta)}`
      : `Estado a ${formatoLargo(new Date())}`,
    descripcion: definicion.descripcion,
    columnas: definicion.columnas,
    filas,
    resumen,
    rango,
    generadoEl: `${formatoLargo(new Date())} a las ${formatoHora(new Date())}`,
    generadoPor: usuario.nombreCompleto,
  }
}

/**
 * Rango de fechas del informe.
 *
 * `hasta` se lleva al final de su día: pedir «del 1 al 31» y perderse todo lo
 * del 31 porque el límite era su medianoche es el error clásico de estos
 * filtros.
 */
export function resolverRango(desde, hasta) {
  const fin = hasta ? sumarDias(inicioDeHoy(hasta), 1) : sumarDias(inicioDeHoy(), 1)
  const inicio = desde ? inicioDeHoy(desde) : sumarDias(fin, -DIAS_POR_DEFECTO)

  if (inicio >= fin) {
    throw new ErrorReglaDeNegocio('La fecha inicial tiene que ser anterior a la final', {
      desde: 'Posterior a «hasta»',
    })
  }

  /// `hasta` se devuelve como el último instante incluido, no como el corte.
  return { desde: inicio, hasta: new Date(fin.getTime() - 1) }
}

/** Nombre del archivo: reconocible en la carpeta de descargas de cualquiera. */
export function nombreArchivo(informe, formato) {
  /// Los dias del nombre se leen en hora de Colombia: `hasta` es el ultimo
  /// instante del dia local, que en UTC ya cae en el dia siguiente.
  const sufijo = informe.rango
    ? `${fechaLocalISO(informe.rango.desde)}_${fechaLocalISO(informe.rango.hasta)}`
    : fechaLocalISO(new Date())

  return `turismo-itagui-${informe.clave}-${sufijo}.${FORMATOS[formato].extension}`
}

/**
 * Genera el informe en el formato pedido.
 *
 * @returns {Promise<{nombre:string, mime:string, contenido:Buffer|import('pdfkit')}>}
 *   El PDF sale como flujo porque puede pesar; los otros dos, ya resueltos.
 */
export async function generar(usuario, { informe: clave, formato = 'xlsx', desde, hasta }, req) {
  const informe = await cargar(usuario, { informe: clave, desde, hasta })

  await registrarDesde(req, {
    accion: 'generar-informe',
    entidad: 'informe',
    cambios: { despues: { informe: clave, formato, filas: informe.filas.length } },
  })

  const nombre = nombreArchivo(informe, formato)

  if (formato === 'csv') {
    return { nombre, mime: FORMATOS.csv.mime, contenido: Buffer.from(aCsv(informe), 'utf8') }
  }
  if (formato === 'pdf') {
    return { nombre, mime: FORMATOS.pdf.mime, flujo: aPdf(informe) }
  }

  return { nombre, mime: FORMATOS.xlsx.mime, contenido: Buffer.from(await aXlsx(informe)) }
}

/** Exportación directa del inventario en CSV, sin pasar por el formulario. */
export async function exportarSitios(usuario, req) {
  return generar(usuario, { informe: 'inventario', formato: 'csv' }, req)
}
