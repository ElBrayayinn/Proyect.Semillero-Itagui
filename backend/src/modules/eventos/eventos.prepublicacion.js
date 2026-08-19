/**
 * Lista de verificacion previa a publicar un evento.
 *
 * Un evento se publica una vez y se lee mil: si sale sin hora o sin lugar, el
 * ciudadano llega tarde o no llega. Las comprobaciones se dividen en dos:
 * `bloqueantes`, sin las cuales no tiene sentido publicar, y `recomendaciones`,
 * que mejoran la ficha pero no impiden la publicacion.
 */

const sinHtml = (texto) =>
  String(texto ?? '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

/** @type {Array<{clave:string, texto:string, bloqueante:boolean, cumple:(e:object)=>boolean}>} */
const COMPROBACIONES = [
  {
    clave: 'titulo',
    texto: 'El evento tiene título',
    bloqueante: true,
    cumple: (e) => Boolean(e.titulo?.trim()),
  },
  {
    clave: 'fecha',
    texto: 'La fecha está definida',
    bloqueante: true,
    cumple: (e) => Boolean(e.fecha),
  },
  {
    clave: 'hora',
    texto: 'Tiene hora de inicio o está marcado como de todo el día',
    bloqueante: true,
    cumple: (e) => Boolean(e.horaInicio) || e.todoElDia === true,
  },
  {
    clave: 'lugar',
    texto: 'Se sabe dónde es: un sitio del inventario o un lugar escrito',
    bloqueante: true,
    cumple: (e) => Boolean(e.sitioId || e.lugarTexto || e.direccionTexto),
  },
  {
    clave: 'descripcion',
    texto: 'La descripción explica el evento (mínimo 120 caracteres)',
    bloqueante: true,
    cumple: (e) => sinHtml(e.descripcion).length >= 120,
  },
  {
    clave: 'portada',
    texto: 'Tiene imagen de portada',
    bloqueante: true,
    cumple: (e) => Boolean(e.imagenPortadaId),
  },
  {
    clave: 'inscripcion',
    texto: 'Si requiere inscripción, el enlace está puesto',
    bloqueante: true,
    cumple: (e) => !e.requiereInscripcion || Boolean(e.urlInscripcion),
  },
  {
    clave: 'costo',
    texto: 'Si no es de entrada libre, el costo está indicado',
    bloqueante: true,
    cumple: (e) => e.entradaLibre !== false || e.costo !== null,
  },
  {
    clave: 'textoAlternativo',
    texto: 'La portada tiene texto alternativo para lectores de pantalla',
    bloqueante: false,
    cumple: (e) => Boolean(e.imagenPortada?.textoAlternativo),
  },
  {
    clave: 'organizador',
    texto: 'Se indica quién organiza',
    bloqueante: false,
    cumple: (e) => Boolean(e.organizador?.trim()),
  },
  {
    clave: 'programacion',
    texto: 'Tiene programación por horas',
    bloqueante: false,
    cumple: (e) => Array.isArray(e.programacion) && e.programacion.length > 0,
  },
  {
    clave: 'seo',
    texto: 'Título y descripción para buscadores',
    bloqueante: false,
    cumple: (e) => Boolean(e.seoTitulo && e.seoDescripcion),
  },
  {
    clave: 'aforo',
    texto: 'Se declara el aforo',
    bloqueante: false,
    cumple: (e) => e.aforo !== null && e.aforo !== undefined,
  },
]

/**
 * @param {object} evento
 * @returns {{listo:boolean, cumplidos:Array, faltantes:Array, bloqueantes:Array,
 *            recomendaciones:Array, avisoCierreDeVias:string|null, texto:string}}
 */
export function verificar(evento) {
  const evaluadas = COMPROBACIONES.map((c) => ({
    clave: c.clave,
    texto: c.texto,
    bloqueante: c.bloqueante,
    cumple: c.cumple(evento),
  }))

  const faltantes = evaluadas.filter((c) => !c.cumple)
  const bloqueantes = faltantes.filter((c) => c.bloqueante)
  const recomendaciones = faltantes.filter((c) => !c.bloqueante)

  const cierre = evento.cierreDeVias
  const avisoCierreDeVias =
    cierre?.aplica && !cierre?.notificadoAMovilidad
      ? 'El evento cierra vías. Al publicarlo se enviará el aviso a la Secretaría de Movilidad.'
      : null

  return {
    listo: bloqueantes.length === 0,
    cumplidos: evaluadas.filter((c) => c.cumple),
    faltantes,
    bloqueantes,
    recomendaciones,
    avisoCierreDeVias,
    texto: bloqueantes.length
      ? `Falta ${bloqueantes.length === 1 ? 'un dato' : `${bloqueantes.length} datos`} para poder publicar`
      : recomendaciones.length
        ? `Se puede publicar, aunque hay ${recomendaciones.length} mejora(s) pendientes`
        : 'Todo listo para publicar',
  }
}

export default verificar
