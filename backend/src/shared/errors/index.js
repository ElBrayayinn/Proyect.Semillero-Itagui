/**
 * Errores de dominio.
 *
 * Todo error que el codigo lanza a proposito hereda de `ErrorApp` y trae su
 * codigo HTTP y su codigo de negocio. El manejador central los traduce a
 * `{error:{codigo, mensaje, detalles}}`, siempre en espanol y siempre apto
 * para mostrarle al ciudadano: si un mensaje no se puede leer en pantalla,
 * no debe estar aqui.
 */

export class ErrorApp extends Error {
  /**
   * @param {string} mensaje Texto que vera la persona.
   * @param {{estado?:number, codigo?:string, detalles?:object|null,
   *          causa?:Error|null}} [opciones]
   */
  constructor(mensaje, opciones = {}) {
    super(mensaje, opciones.causa ? { cause: opciones.causa } : undefined)
    this.name = new.target.name
    this.estado = opciones.estado ?? 500
    this.codigo = opciones.codigo ?? 'ERROR_INTERNO'
    this.detalles = opciones.detalles ?? null
    /// Marca los errores previstos: los imprevistos no filtran su mensaje.
    this.esperado = this.estado < 500
    Error.captureStackTrace?.(this, new.target)
  }
}

/** 422 — el cuerpo, los parametros o la consulta no pasaron zod. */
export class ErrorValidacion extends ErrorApp {
  /** @param {Record<string,string>} detalles Mensaje por campo, para marcar inputs. */
  constructor(detalles = {}, mensaje = 'Revisa los datos del formulario') {
    super(mensaje, { estado: 422, codigo: 'DATOS_INVALIDOS', detalles })
  }
}

/** 401 — falta sesion o el token no sirve. */
export class ErrorNoAutenticado extends ErrorApp {
  constructor(mensaje = 'Inicia sesión para continuar', codigo = 'NO_AUTENTICADO') {
    super(mensaje, { estado: 401, codigo })
  }
}

/** 403 — hay sesion, pero el rol no alcanza. */
export class ErrorSinPermiso extends ErrorApp {
  constructor(mensaje = 'Tu rol no permite esta acción', detalles = null) {
    super(mensaje, { estado: 403, codigo: 'SIN_PERMISO', detalles })
  }
}

/** 404 */
export class ErrorNoEncontrado extends ErrorApp {
  constructor(mensaje = 'No encontramos lo que buscas') {
    super(mensaje, { estado: 404, codigo: 'NO_ENCONTRADO' })
  }
}

/** 409 — choque con algo que ya existe (slug, correo, radicado). */
export class ErrorConflicto extends ErrorApp {
  constructor(mensaje = 'Ese registro ya existe', detalles = null) {
    super(mensaje, { estado: 409, codigo: 'CONFLICTO', detalles })
  }
}

/**
 * 400 — los datos son validos pero la operacion no procede: publicar una ficha
 * incompleta, aprobar una solicitud ya resuelta, responder una PQRS cerrada.
 */
export class ErrorReglaDeNegocio extends ErrorApp {
  constructor(mensaje, detalles = null, codigo = 'REGLA_DE_NEGOCIO') {
    super(mensaje, { estado: 400, codigo, detalles })
  }
}

/** 429 */
export class ErrorDemasiadasPeticiones extends ErrorApp {
  constructor(mensaje = 'Demasiadas peticiones. Espera un momento e inténtalo de nuevo') {
    super(mensaje, { estado: 429, codigo: 'DEMASIADAS_PETICIONES' })
  }
}

/** 502 — fallo de un tercero (ArcGIS, SMTP). Nunca rompe la vista sin explicar. */
export class ErrorServicioExterno extends ErrorApp {
  /**
   * @param {string} servicio Nombre del proveedor, tal como se le dice a la gente.
   * @param {string|null} [motivo] Detalle tecnico: va al log, nunca a la pantalla.
   * @param {Error|null} [causa]
   */
  constructor(servicio, motivo = null, causa = null) {
    super(`El servicio de ${servicio} no respondió`, {
      estado: 502,
      codigo: 'SERVICIO_EXTERNO',
      detalles: { servicio },
      causa,
    })
    /// El «por qué» se guarda aparte: al ciudadano no le sirve y al log sí.
    this.motivo = motivo
  }
}

/** 503 — modo mantenimiento activo desde la configuracion del panel. */
export class ErrorMantenimiento extends ErrorApp {
  constructor(mensaje = 'El portal está en mantenimiento. Vuelve en unos minutos') {
    super(mensaje, { estado: 503, codigo: 'EN_MANTENIMIENTO' })
  }
}

/** 413 — archivo mas grande que el limite del formulario. */
export class ErrorArchivoGrande extends ErrorApp {
  constructor(mensaje = 'El archivo supera el tamaño permitido', detalles = null) {
    super(mensaje, { estado: 413, codigo: 'ARCHIVO_GRANDE', detalles })
  }
}
