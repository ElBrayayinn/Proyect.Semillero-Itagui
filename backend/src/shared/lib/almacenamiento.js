/**
 * Almacenamiento de archivos detras de una abstraccion.
 *
 * Los modulos no saben si el archivo termina en disco o en S3: piden
 * `almacenamiento.guardar(...)` y reciben una URL. Cambiar de proveedor es
 * cambiar `ALMACENAMIENTO` en el entorno, sin tocar ningun modulo.
 */

import fs from 'node:fs/promises'
import path from 'node:path'
import crypto from 'node:crypto'

import config from '../../config/index.js'
import logger from './logger.js'
import { ErrorApp } from '../errors/index.js'
import { aSlug } from './slug.js'

/** Prefijo publico bajo el que Express sirve el disco local. */
export const RUTA_PUBLICA = '/almacen'

const RAIZ = path.resolve(config.almacenamiento.ruta)

/** Nombre unico y limpio: `2026-08/parque-ditaires-a1b2c3d4.webp`. */
export function nombreDestino(nombreOriginal, carpeta = 'general', extension = null) {
  const ext = extension ?? path.extname(nombreOriginal).toLowerCase().replace(/[^.a-z0-9]/g, '')
  const base = aSlug(path.basename(nombreOriginal, path.extname(nombreOriginal))) || 'archivo'
  const sufijo = crypto.randomBytes(4).toString('hex')
  const mes = new Date().toISOString().slice(0, 7)
  return path.posix.join(carpeta, mes, `${base.slice(0, 60)}-${sufijo}${ext}`)
}

// --- Disco local ----------------------------------------------------------

const local = {
  async guardar(buffer, ruta) {
    const destino = path.join(RAIZ, ruta)
    await fs.mkdir(path.dirname(destino), { recursive: true })
    await fs.writeFile(destino, buffer)
    return { ruta, url: this.url(ruta), tamanoBytes: buffer.length }
  },

  async eliminar(ruta) {
    try {
      await fs.unlink(path.join(RAIZ, ruta))
      return true
    } catch (error) {
      /// Borrar algo que ya no esta no es un fallo.
      if (error.code === 'ENOENT') return false
      throw error
    }
  },

  url(ruta) {
    return `${config.urlApi}${RUTA_PUBLICA}/${ruta.split(path.sep).join('/')}`
  },

  async espacioUsado() {
    async function pesar(directorio) {
      let total = 0
      let entradas
      try {
        entradas = await fs.readdir(directorio, { withFileTypes: true })
      } catch (error) {
        if (error.code === 'ENOENT') return 0
        throw error
      }
      for (const entrada of entradas) {
        const completa = path.join(directorio, entrada.name)
        if (entrada.isDirectory()) total += await pesar(completa)
        else total += (await fs.stat(completa)).size
      }
      return total
    }
    return pesar(RAIZ)
  },

  async preparar() {
    await fs.mkdir(RAIZ, { recursive: true })
    logger.info(`Almacenamiento local en ${RAIZ}`)
  },
}

// --- S3 -------------------------------------------------------------------

/**
 * Implementacion para S3. Mantiene la misma interfaz que el disco local; para
 * activarla basta instalar `@aws-sdk/client-s3` y poner `ALMACENAMIENTO=s3`.
 * Se deja explicita para que el cambio no obligue a tocar los modulos.
 */
const s3 = {
  async cliente() {
    try {
      const { S3Client } = await import('@aws-sdk/client-s3')
      return new S3Client({
        region: config.almacenamiento.s3.region,
        credentials: {
          accessKeyId: config.almacenamiento.s3.clave,
          secretAccessKey: config.almacenamiento.s3.secreto,
        },
      })
    } catch {
      throw new ErrorApp(
        'El almacenamiento en S3 requiere instalar @aws-sdk/client-s3 en el servidor',
        { estado: 500, codigo: 'ALMACENAMIENTO_NO_DISPONIBLE' },
      )
    }
  },

  async guardar(buffer, ruta, mimeType = 'application/octet-stream') {
    const { PutObjectCommand } = await import('@aws-sdk/client-s3')
    const cliente = await this.cliente()
    await cliente.send(
      new PutObjectCommand({
        Bucket: config.almacenamiento.s3.bucket,
        Key: ruta,
        Body: buffer,
        ContentType: mimeType,
      }),
    )
    return { ruta, url: this.url(ruta), tamanoBytes: buffer.length }
  },

  async eliminar(ruta) {
    const { DeleteObjectCommand } = await import('@aws-sdk/client-s3')
    const cliente = await this.cliente()
    await cliente.send(
      new DeleteObjectCommand({ Bucket: config.almacenamiento.s3.bucket, Key: ruta }),
    )
    return true
  },

  url(ruta) {
    const base = config.almacenamiento.s3.urlPublica?.replace(/\/$/, '') ?? ''
    return `${base}/${ruta}`
  },

  /// S3 no cobra por directorio: el uso lo reporta la suma de `tamanoBytes`.
  async espacioUsado() {
    return null
  },

  async preparar() {
    logger.info(`Almacenamiento en S3, bucket ${config.almacenamiento.s3.bucket}`)
  },
}

const proveedor = config.almacenamiento.proveedor === 's3' ? s3 : local

export const almacenamiento = {
  /**
   * Guarda un archivo y devuelve su URL publica.
   * @param {Buffer} buffer
   * @param {{nombreOriginal:string, carpeta?:string, extension?:string|null,
   *          mimeType?:string}} opciones
   * @returns {Promise<{ruta:string, url:string, tamanoBytes:number}>}
   */
  guardar(buffer, { nombreOriginal, carpeta = 'general', extension = null, mimeType }) {
    const ruta = nombreDestino(nombreOriginal, carpeta, extension)
    return proveedor.guardar(buffer, ruta, mimeType)
  },

  eliminar: (ruta) => proveedor.eliminar(ruta),
  url: (ruta) => proveedor.url(ruta),
  espacioUsado: () => proveedor.espacioUsado(),
  preparar: () => proveedor.preparar(),
  raiz: RAIZ,
  cuotaBytes: config.almacenamiento.cuotaBytes,
}

/** Ruta relativa a partir de una URL guardada, para poder borrar el archivo. */
export function rutaDesdeUrl(url) {
  const marca = `${RUTA_PUBLICA}/`
  const posicion = String(url ?? '').indexOf(marca)
  if (posicion === -1) return null
  return decodeURIComponent(String(url).slice(posicion + marca.length))
}

export default almacenamiento
