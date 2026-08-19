/**
 * Vocabulario de los servicios de una ficha.
 *
 * En la base los servicios son un JSON de banderas (`accesibleEnSilla: true`).
 * Eso es lo correcto para consultar y filtrar, pero no se puede pintar: hace
 * falta el texto en español y el icono. Ese par vive aqui y no en el frontend
 * porque el que manda es el dato: si manana se agrega «guarderia de mascotas»,
 * se agrega en un solo archivo y aparece en la ficha, en la app movil y en
 * cualquier otro consumidor de la API sin tocar ninguno de los tres.
 *
 * El orden de la lista es el orden en que se muestran: primero lo que decide si
 * la visita es posible (acceso, entrada, transporte) y despues la comodidad.
 */

const CATALOGO = [
  { clave: 'accesibleEnSilla', texto: 'Accesible en silla de ruedas', icono: 'accessible' },
  { clave: 'entradaLibre', texto: 'Entrada libre', icono: 'plus' },
  { clave: 'parqueadero', texto: 'Parqueadero', icono: 'parking' },
  { clave: 'ciclorruta', texto: 'Ciclorruta hasta la entrada', icono: 'route' },
  { clave: 'transportePublico', texto: 'Transporte público cerca', icono: 'bus' },
  { clave: 'banosPublicos', texto: 'Baños públicos', icono: 'check' },
  { clave: 'wifi', texto: 'WiFi gratuito', icono: 'wifi' },
  { clave: 'mascotas', texto: 'Admite mascotas', icono: 'heart' },
  { clave: 'guiaDisponible', texto: 'Guía disponible', icono: 'users' },
  { clave: 'zonaInfantil', texto: 'Zona infantil', icono: 'star' },
  { clave: 'domicilios', texto: 'Domicilios', icono: 'navigation' },
]

/**
 * Servicios activos de una ficha, con texto e icono.
 *
 * Solo salen los que estan en `true`: una lista que dice «Sin WiFi» junto a
 * «Con parqueadero» se lee como un reproche, y el diseno muestra solo lo que
 * el sitio si ofrece.
 *
 * @param {object} servicios
 * @param {{duracionSugeridaTexto?:string|null}} [extra]
 * @returns {Array<{clave:string, texto:string, icono:string}>}
 */
export function serviciosLegibles(servicios = {}, { duracionSugeridaTexto = null } = {}) {
  const activos = CATALOGO.filter((servicio) => servicios?.[servicio.clave] === true)

  // La duracion sugerida no es una bandera, pero el diseno la muestra en la
  // misma tira y es de lo primero que se mira: «visita de 2 a 4 horas».
  if (duracionSugeridaTexto) {
    activos.unshift({
      clave: 'duracion',
      texto: `Visita de ${duracionSugeridaTexto}`,
      icono: 'clock',
    })
  }

  return activos
}

export { CATALOGO as CATALOGO_SERVICIOS }
