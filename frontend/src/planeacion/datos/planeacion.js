/**
 * Planificador de visita y «Mi recorrido»: llamadas a la API y persistencia en
 * el cliente.
 *
 * El portal público no tiene cuentas. Guardar un sitio y armar un recorrido
 * funcionan sin registrarse, en `localStorage`, y solo suben al servidor cuando
 * el visitante decide guardar o compartir el plan: ahí nace un `MiRecorrido`
 * con su código de ocho caracteres, que es la credencial y el enlace a la vez.
 */

import api from '@/compartido/datos/api.js'

const LLAVE_GUARDADOS = 'turismo-itagui:guardados'
const LLAVE_RECORRIDO = 'turismo-itagui:mi-recorrido'
const LLAVE_CODIGO = 'turismo-itagui:codigo-plan'

/** Duraciones del formulario. La etiqueta es del portal; los minutos, de la API. */
export const DURACIONES = [
  { id: 'UN_PAR_DE_HORAS', texto: 'Un par de horas', minutos: 120 },
  { id: 'MEDIO_DIA', texto: 'Medio día', minutos: 240 },
  { id: 'DIA_COMPLETO', texto: 'Un día completo', minutos: 480 },
  { id: 'FIN_DE_SEMANA', texto: 'Fin de semana', minutos: 960 },
]

export const COMPANIAS = [
  { id: 'SOLO', texto: 'Solo', icono: 'user' },
  { id: 'PAREJA', texto: 'En pareja', icono: 'heart' },
  { id: 'FAMILIA', texto: 'En familia', icono: 'grupo' },
  { id: 'GRUPO', texto: 'En grupo', icono: 'users' },
]

export const MODOS = [
  { id: 'PIE', texto: 'A pie', icono: 'walk' },
  { id: 'BICICLETA', texto: 'En bicicleta', icono: 'route' },
  { id: 'VEHICULO', texto: 'En vehículo', icono: 'navigation' },
]

/**
 * Preferencias del formulario. Las tres son banderas que el algoritmo del
 * servidor entiende; la nota explica qué cambia en el plan, que es lo único
 * que le interesa a quien las marca.
 */
export const PREFERENCIAS = [
  {
    id: 'soloAccesibles',
    titulo: 'Solo sitios accesibles',
    nota: 'Descarta las paradas sin acceso en silla de ruedas.',
  },
  {
    id: 'evitarCaminatasLargas',
    titulo: 'Evitar caminatas largas',
    nota: 'Prefiere paradas cercanas entre sí aunque sean menos.',
  },
  {
    id: 'incluirComida',
    titulo: 'Reservar tiempo para almorzar',
    nota: 'Encaja una parada de comida a mitad del recorrido.',
  },
]

/** Pasos del formulario, en el orden del diseño. */
export const PASOS = ['Cuándo vienes', 'Qué te interesa', 'Tus paradas']

/**
 * `localStorage` falla en navegación privada de Safari y con cookies de sitio
 * bloqueadas. Que el visitante no pueda guardar un sitio es un fastidio; que la
 * ficha entera reviente por eso, no es aceptable.
 */
function leer(llave, porDefecto) {
  try {
    const crudo = window.localStorage.getItem(llave)
    return crudo ? JSON.parse(crudo) : porDefecto
  } catch {
    return porDefecto
  }
}

function escribir(llave, valor) {
  try {
    window.localStorage.setItem(llave, JSON.stringify(valor))
  } catch {
    /// Sin almacenamiento la sesión sigue funcionando; solo no sobrevive al cierre.
  }
}

export const leerGuardados = () => leer(LLAVE_GUARDADOS, [])
export const escribirGuardados = (lista) => escribir(LLAVE_GUARDADOS, lista)

export const leerRecorrido = () => leer(LLAVE_RECORRIDO, [])
export const escribirRecorrido = (lista) => escribir(LLAVE_RECORRIDO, lista)

export const leerCodigo = () => leer(LLAVE_CODIGO, null)
export const escribirCodigo = (codigo) => escribir(LLAVE_CODIGO, codigo)

// --- API -------------------------------------------------------------------

export const generarPlan = (peticion) => api.crear('/planificador/generar', peticion)

export const obtenerPlan = (codigo, senal) =>
  api.obtener(`/planificador/${codigo}`, undefined, senal)

export const actualizarPlan = (codigo, cambios) => api.modificar(`/planificador/${codigo}`, cambios)

/** El PDF se abre en otra pestaña: no pasa por `fetch`. */
export const urlPdfDelPlan = (codigo) => api.url(`/planificador/${codigo}/pdf`)

/**
 * Anota que alguien se llevó el plan en PDF.
 *
 * Casi toda la analítica la registra el servidor al servir cada recurso, pero
 * una descarga es una navegación del navegador y ahí no hay respuesta que
 * anotar. El fallo se traga a propósito: perder una estadística no puede
 * impedir que la descarga siga adelante.
 */
export const registrarDescarga = () =>
  api.crear('/analitica', { tipo: 'DESCARGA_MEDIA' }).catch(() => {})
