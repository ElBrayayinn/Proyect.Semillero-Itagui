/**
 * Como se dicen en espanol los enums del esquema.
 *
 * En la base un recorrido es `CON_NINOS` y una dificultad es `BAJA`, que es lo
 * correcto: mayusculas, sin tildes y estables aunque cambie la redaccion. Pero
 * eso no se pinta. Ese texto tiene que salir del servidor y no del frontend por
 * la misma razon que los servicios de una ficha: el que sabe que significa
 * `CON_NINOS` es quien definio el enum, y si manana se agrega un tipo nuevo se
 * agrega aqui y aparece en todas partes.
 *
 * Cada `texto` va como se lee en una frase; el frontend lo mete en una pastilla
 * y decide si lo pone en mayuscula.
 */

const TIPOS_RECORRIDO = {
  CULTURAL: 'Cultural',
  GASTRONOMICO: 'Gastronómico',
  NATURAL: 'Naturaleza',
  CON_NINOS: 'Con niños',
  DEPORTIVO: 'Deportivo',
  CORTO: 'Corto',
  ACCESIBLE: 'Accesible',
}

const DIFICULTADES = {
  BAJA: 'Baja',
  MEDIA: 'Media',
  ALTA: 'Alta',
}

const CATEGORIAS_EVENTO = {
  MUSICA: 'Música',
  DEPORTE: 'Deporte',
  INFANTIL: 'Infantil',
  FERIA: 'Feria',
  CULTURAL: 'Cultural',
  CIUDADANO: 'Ciudadano',
}

const MODOS_RUTA = {
  PIE: 'A pie',
  BICICLETA: 'En bicicleta',
  VEHICULO: 'En vehículo',
}

const COMPANIAS = {
  SOLO: 'Solo',
  PAREJA: 'En pareja',
  FAMILIA: 'En familia',
  GRUPO: 'En grupo',
}

/// Un valor sin traducir se devuelve tal cual: preferible ver `CON_NINOS` en la
/// pantalla que un hueco que nadie sabe de donde salio.
const traducir = (mapa) => (valor) => (valor ? (mapa[valor] ?? valor) : null)

export const tipoDeRecorrido = traducir(TIPOS_RECORRIDO)
export const dificultadTexto = traducir(DIFICULTADES)
export const categoriaDeEvento = traducir(CATEGORIAS_EVENTO)
export const modoTexto = traducir(MODOS_RUTA)
export const companiaTexto = traducir(COMPANIAS)

/** Catalogo `{valor, texto}` para armar los filtros del portal. */
const aOpciones = (mapa) => Object.entries(mapa).map(([valor, texto]) => ({ valor, texto }))

export const OPCIONES_TIPO_RECORRIDO = aOpciones(TIPOS_RECORRIDO)
export const OPCIONES_DIFICULTAD = aOpciones(DIFICULTADES)
export const OPCIONES_CATEGORIA_EVENTO = aOpciones(CATEGORIAS_EVENTO)
export const OPCIONES_MODO = aOpciones(MODOS_RUTA)
export const OPCIONES_COMPANIA = aOpciones(COMPANIAS)
