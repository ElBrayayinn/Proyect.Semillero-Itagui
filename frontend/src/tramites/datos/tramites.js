/**
 * Trámites ciudadanos: registro de sitios y PQRS.
 *
 * Los dos formularios llevan archivos adjuntos, así que viajan como
 * `FormData` y no como JSON. Se arma aquí y no en la vista para que el
 * componente no tenga que saber cómo se llama cada campo del multipart, que es
 * un detalle del contrato con el servidor.
 */

import api from '@/compartido/datos/api.js'

/** Tipos de PQRS. El plazo de ley lo calcula el servidor según el tipo. */
export const TIPOS_PQRS = [
  { valor: 'PETICION', texto: 'Petición' },
  { valor: 'QUEJA', texto: 'Queja' },
  { valor: 'RECLAMO', texto: 'Reclamo' },
  { valor: 'SUGERENCIA', texto: 'Sugerencia' },
  { valor: 'FELICITACION', texto: 'Felicitación' },
]

/** Pasos del registro de sitios, en el orden del diseño. */
export const PASOS_REGISTRO = ['Datos del sitio', 'Ubicación y contacto', 'Documentos']

/**
 * Convierte un objeto plano en `FormData`.
 *
 * Los `undefined` y los `null` no se añaden: un campo opcional vacío no debe
 * llegar como la cadena «undefined», que es exactamente lo que pasa si se
 * confía en la conversión implícita de `FormData.append`.
 */
function aFormulario(campos, archivos = {}) {
  const formulario = new FormData()

  for (const [clave, valor] of Object.entries(campos)) {
    if (valor === undefined || valor === null || valor === '') continue
    formulario.append(clave, typeof valor === 'boolean' ? String(valor) : valor)
  }

  for (const [clave, lista] of Object.entries(archivos)) {
    for (const archivo of lista ?? []) formulario.append(clave, archivo)
  }

  return formulario
}

/**
 * Radica una solicitud de registro de sitio.
 * @param {object} datos Campos del formulario.
 * @param {{fotos?:File[], camaraComercio?:File[], autorizacionImagenes?:File[]}} archivos
 */
export const registrarSitio = (datos, archivos) =>
  api.enviar('/solicitudes', aFormulario(datos, archivos))

/**
 * Estado de una solicitud.
 *
 * Pide el radicado y el correo con el que se radicó, y va por POST: el
 * radicado es correlativo, así que por sí solo no identifica a nadie, y el
 * correo no debe acabar escrito en la URL.
 */
export const estadoDeSolicitud = (radicado, correo) =>
  api.crear('/solicitudes/consulta', { radicado, correo })

/**
 * Radica una PQRS.
 * @param {object} datos
 * @param {{adjuntos?:File[]}} archivos
 */
export const radicarPqrs = (datos, archivos) => api.enviar('/pqrs', aFormulario(datos, archivos))

export const estadoDePqrs = (radicado, correo) =>
  api.crear('/pqrs/consulta', { radicado, correo })

/** Del prefijo del radicado se deduce a qué trámite pertenece. */
export const tramiteDelRadicado = (radicado) =>
  /^PQRS-/i.test(String(radicado ?? '').trim()) ? 'pqrs' : 'solicitud'
