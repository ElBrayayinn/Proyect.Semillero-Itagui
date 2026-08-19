/** Esquemas de la configuración del portal. */

import { z } from 'zod'

/**
 * El PATCH recibe un objeto clave-valor: `{modoMantenimiento: true}`. Las
 * claves conocidas se validan por su forma; el resto se rechaza, para que un
 * error de tecleo no cree una clave fantasma que nadie lee.
 */
export const ESQUEMAS_POR_CLAVE = {
  datosInstitucionales: z.object({
    nombrePortal: z.string().trim().min(3).max(120),
    dependencia: z.string().trim().max(200),
    correo: z.string().trim().email('El correo institucional no es válido').max(160),
    telefono: z.string().trim().max(60),
    direccion: z.string().trim().max(200),
    horarioAtencion: z.string().trim().max(160),
    nit: z.string().trim().max(40),
  }),
  mostrarAbiertoAhora: z.boolean(),
  permitirResenas: z.boolean(),
  registroPublicoHabilitado: z.boolean(),
  versionInglesActiva: z.boolean(),
  modoMantenimiento: z.boolean(),
  avisoMantenimiento: z.string().trim().min(10, 'El aviso debe explicar qué pasa').max(300),
  integraciones: z.record(
    z.object({ activa: z.boolean(), nota: z.string().trim().max(200).optional() }),
  ),
  /// Capa base del mapa. Las plantillas llevan {z}/{x}/{y}, no se validan por URL.
  cartografia: z.object({
    capaBase: z.string().trim().min(10).max(500),
    atribucion: z.string().trim().max(200),
    capaRespaldo: z.string().trim().max(500).optional(),
    atribucionRespaldo: z.string().trim().max(200).optional(),
    centro: z.object({ lat: z.coerce.number(), lng: z.coerce.number() }),
    zoom: z.coerce.number().int().min(1).max(22),
    zoomMinimo: z.coerce.number().int().min(1).max(22).optional(),
    zoomMaximo: z.coerce.number().int().min(1).max(22).optional(),
  }),
  seo: z.object({
    tituloPorDefecto: z.string().trim().min(10).max(70, 'El título no debe pasar de 70 caracteres'),
    descripcionPorDefecto: z
      .string()
      .trim()
      .min(50, 'La descripción debe explicar el portal')
      .max(180, 'La descripción no debe pasar de 180 caracteres'),
    imagenPorDefecto: z.string().trim().max(255),
    twitter: z.string().trim().max(40).optional(),
    idiomaPrincipal: z.string().trim().max(10),
  }),
}

export const CLAVES = Object.keys(ESQUEMAS_POR_CLAVE)

export const esquemaGuardar = z
  .object(
    Object.fromEntries(CLAVES.map((clave) => [clave, ESQUEMAS_POR_CLAVE[clave].optional()])),
  )
  .strict('Esa clave de configuración no existe')
  .refine((datos) => Object.keys(datos).length > 0, { message: 'No enviaste ningún cambio' })
