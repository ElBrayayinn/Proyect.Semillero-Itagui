import 'dotenv/config'
import { z } from 'zod'

/**
 * Variables de entorno validadas al arrancar. Si falta algo o viene mal, el
 * proceso muere aqui con un mensaje legible en vez de fallar a media peticion.
 */

const booleano = z
  .enum(['true', 'false', '1', '0'])
  .transform((v) => v === 'true' || v === '1')

const esquema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PUERTO: z.coerce.number().int().positive().default(4000),
  ZONA_HORARIA: z.string().default('America/Bogota'),

  DATABASE_URL: z.string().min(1, 'DATABASE_URL es obligatoria'),

  ORIGEN_FRONTEND: z.string().default('http://localhost:5173'),
  URL_PORTAL: z.string().url().default('http://localhost:5173'),
  URL_API: z.string().url().default('http://localhost:4000'),

  JWT_SECRETO: z.string().min(16, 'JWT_SECRETO debe tener al menos 16 caracteres'),
  JWT_SECRETO_REFRESCO: z.string().min(16),
  JWT_EXPIRA: z.string().default('15m'),
  JWT_REFRESCO_EXPIRA_DIAS: z.coerce.number().int().positive().default(7),
  DOMINIO_CORREO_INSTITUCIONAL: z.string().default('itagui.gov.co'),

  ADMIN_CORREO: z.string().email().default('admin@itagui.gov.co'),
  ADMIN_CONTRASENA: z.string().min(8).default('Itagui2026*'),
  ADMIN_NOMBRE: z.string().default('Administrador del portal'),

  ALMACENAMIENTO: z.enum(['local', 's3']).default('local'),
  ALMACENAMIENTO_RUTA: z.string().default('./almacen'),
  ALMACENAMIENTO_CUOTA_GB: z.coerce.number().positive().default(10),
  S3_BUCKET: z.string().optional(),
  S3_REGION: z.string().optional(),
  S3_CLAVE: z.string().optional(),
  S3_SECRETO: z.string().optional(),
  S3_URL_PUBLICA: z.string().optional(),

  SMTP_HOST: z.string().optional(),
  SMTP_PUERTO: z.coerce.number().int().default(587),
  SMTP_SEGURO: booleano.default('false'),
  SMTP_USUARIO: z.string().optional(),
  SMTP_CONTRASENA: z.string().optional(),
  CORREO_REMITENTE: z.string().default('Turismo Itagui <turismo@itagui.gov.co>'),
  /// Destinatario del aviso de cierre de vias cuando se publica un evento.
  CORREO_MOVILIDAD: z.string().email().default('movilidad@itagui.gov.co'),

  ARCGIS_API_KEY: z.string().optional(),
  /// Alternativa a la API key: OAuth de aplicación (client_credentials). Se usa
  /// cuando la cuenta de ArcGIS no tiene privilegio para generar API keys.
  ARCGIS_CLIENT_ID: z.string().optional(),
  ARCGIS_CLIENT_SECRET: z.string().optional(),
  /// El servicio compara el header Referer contra el registrado en las
  /// credenciales; Node no lo manda solo, hay que fijarlo a mano.
  ARCGIS_REFERER: z.string().optional(),
  ARCGIS_URL_RUTAS: z
    .string()
    .default('https://route-api.arcgis.com/arcgis/rest/services/World/Route/NAServer/Route_World'),
  ARCGIS_URL_MATRIZ: z
    .string()
    .default(
      'https://route-api.arcgis.com/arcgis/rest/services/World/OriginDestinationCostMatrix/NAServer/OriginDestinationCostMatrix_World',
    ),
  ARCGIS_CACHE_HORAS: z.coerce.number().positive().default(24),
})

const resultado = esquema.safeParse(process.env)

if (!resultado.success) {
  const detalle = resultado.error.issues
    .map((i) => `  · ${i.path.join('.')}: ${i.message}`)
    .join('\n')
  console.error(`\nNo se pudo arrancar: revisa el archivo .env\n${detalle}\n`)
  process.exit(1)
}

const env = resultado.data

/**
 * Comprobaciones que solo aplican en produccion.
 *
 * El `.env` que viene con el repositorio trae valores de ejemplo para poder
 * levantar el portal en un minuto. Eso esta bien en un portatil y es un
 * agujero en un servidor: un `JWT_SECRETO` publicado en el repositorio permite
 * a cualquiera firmarse un token de administrador. Aqui el proceso se niega a
 * arrancar antes de atender la primera peticion, que es el unico momento en el
 * que el fallo todavia es barato.
 */
const SECRETOS_DE_EJEMPLO = [
  'cambia-esto-por-un-secreto-largo-y-aleatorio',
  'cambia-esto-tambien-por-otro-distinto',
]

if (env.NODE_ENV === 'production') {
  const problemas = []

  const revisarSecreto = (clave, valor) => {
    if (SECRETOS_DE_EJEMPLO.includes(valor) || /^cambia[- ]?esto/i.test(valor)) {
      problemas.push(`${clave} sigue teniendo el valor de ejemplo del repositorio`)
    } else if (valor.length < 32) {
      problemas.push(`${clave} debe tener al menos 32 caracteres (genera uno con: openssl rand -hex 32)`)
    }
  }

  revisarSecreto('JWT_SECRETO', env.JWT_SECRETO)
  revisarSecreto('JWT_SECRETO_REFRESCO', env.JWT_SECRETO_REFRESCO)

  /// Con el mismo secreto para ambos, un token de refresco valdria como token
  /// de acceso y la expiracion corta del acceso dejaria de servir de nada.
  if (env.JWT_SECRETO === env.JWT_SECRETO_REFRESCO) {
    problemas.push('JWT_SECRETO y JWT_SECRETO_REFRESCO deben ser distintos')
  }

  if (env.ADMIN_CONTRASENA === 'Itagui2026*') {
    problemas.push('ADMIN_CONTRASENA sigue siendo la de ejemplo del repositorio')
  }

  if (!/^https:/.test(env.URL_PORTAL) || !/^https:/.test(env.URL_API)) {
    problemas.push('URL_PORTAL y URL_API deben ir por HTTPS: la cookie de sesión es `secure`')
  }

  if (problemas.length) {
    console.error(
      `\nNo se puede arrancar en producción con esta configuración:\n${problemas
        .map((p) => `  · ${p}`)
        .join('\n')}\n`,
    )
    process.exit(1)
  }
}

export const config = {
  entorno: env.NODE_ENV,
  esProduccion: env.NODE_ENV === 'production',
  puerto: env.PUERTO,
  zonaHoraria: env.ZONA_HORARIA,

  urlPortal: env.URL_PORTAL.replace(/\/$/, ''),
  urlApi: env.URL_API.replace(/\/$/, ''),
  origenesPermitidos: env.ORIGEN_FRONTEND.split(',').map((o) => o.trim()).filter(Boolean),

  jwt: {
    secreto: env.JWT_SECRETO,
    secretoRefresco: env.JWT_SECRETO_REFRESCO,
    expira: env.JWT_EXPIRA,
    refrescoExpiraDias: env.JWT_REFRESCO_EXPIRA_DIAS,
  },
  dominioInstitucional: env.DOMINIO_CORREO_INSTITUCIONAL,

  admin: {
    correo: env.ADMIN_CORREO,
    contrasena: env.ADMIN_CONTRASENA,
    nombre: env.ADMIN_NOMBRE,
  },

  almacenamiento: {
    proveedor: env.ALMACENAMIENTO,
    ruta: env.ALMACENAMIENTO_RUTA,
    cuotaBytes: env.ALMACENAMIENTO_CUOTA_GB * 1024 * 1024 * 1024,
    s3: {
      bucket: env.S3_BUCKET,
      region: env.S3_REGION,
      clave: env.S3_CLAVE,
      secreto: env.S3_SECRETO,
      urlPublica: env.S3_URL_PUBLICA,
    },
  },

  correo: {
    host: env.SMTP_HOST,
    puerto: env.SMTP_PUERTO,
    seguro: env.SMTP_SEGURO,
    usuario: env.SMTP_USUARIO,
    contrasena: env.SMTP_CONTRASENA,
    remitente: env.CORREO_REMITENTE,
    movilidad: env.CORREO_MOVILIDAD,
    /// Sin host configurado los correos se imprimen en consola.
    habilitado: Boolean(env.SMTP_HOST),
  },

  arcgis: {
    apiKey: env.ARCGIS_API_KEY,
    clientId: env.ARCGIS_CLIENT_ID,
    clientSecret: env.ARCGIS_CLIENT_SECRET,
    referer: env.ARCGIS_REFERER,
    urlRutas: env.ARCGIS_URL_RUTAS,
    urlMatriz: env.ARCGIS_URL_MATRIZ,
    cacheHoras: env.ARCGIS_CACHE_HORAS,
    habilitado: Boolean(env.ARCGIS_API_KEY) || Boolean(env.ARCGIS_CLIENT_ID && env.ARCGIS_CLIENT_SECRET),
  },

  /// Limites de subida, en bytes.
  subidas: {
    fotoPublica: 2 * 1024 * 1024,
    fotoPanel: 20 * 1024 * 1024,
    documento: 5 * 1024 * 1024,
  },
}

export default config
