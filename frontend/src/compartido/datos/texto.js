/**
 * Conversión del contenido editorial a párrafos.
 *
 * Las descripciones largas se guardan como HTML sencillo —`<p>` y poco más—
 * porque así llegan del panel y del seed. El portal no las inyecta en el DOM:
 * las parte en párrafos y les quita las etiquetas, de modo que React escapa el
 * texto y no hay forma de que una descripción publique marcado. Importa
 * porque parte de ese contenido lo escribe la ciudadanía: la entradilla de una
 * solicitud aprobada acaba siendo la descripción de una ficha.
 */

/**
 * @param {string|null|undefined} html Descripción tal como llega de la API.
 * @returns {string[]} Un párrafo por elemento, ya sin etiquetas ni vacíos.
 */
export function comoParrafos(html) {
  return String(html ?? '')
    /// Los `</p>` marcan el corte; los saltos dobles cubren el texto plano,
    /// que es como se guarda lo que escribe un ciudadano en un formulario.
    .split(/<\/p>|\n{2,}/)
    .map((parrafo) => parrafo.replace(/<[^>]+>/g, '').trim())
    .filter(Boolean)
}

export default comoParrafos
