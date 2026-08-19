/**
 * Calidad de la ficha.
 *
 * El panel muestra un porcentaje y, sobre todo, **que falta**. Un numero sin
 * lista de pendientes no sirve para trabajar: lo util es «faltan los horarios y
 * dos fotos sin texto alternativo», no «73 %».
 *
 * Las reglas estan aqui, en un solo sitio y con su puntaje explicito, para que
 * la Secretaria pueda discutirlas mirando este archivo.
 */

/** Reglas de calidad. La suma de los puntos da 100. */
export const REGLAS = [
  {
    clave: 'entradilla',
    puntos: 8,
    titulo: 'Entradilla completa',
    falta: 'Escribe una entradilla de al menos 80 caracteres',
    cumple: (s) => (s.entradilla?.length ?? 0) >= 80,
  },
  {
    clave: 'descripcion',
    puntos: 15,
    titulo: 'Descripción larga',
    falta: 'La descripción es corta: cuenta la historia del sitio en al menos 400 caracteres',
    cumple: (s) => textoPlano(s.descripcionLarga).length >= 400,
  },
  {
    clave: 'portada',
    puntos: 10,
    titulo: 'Fotografía de portada',
    falta: 'Elige una fotografía de portada',
    cumple: (s) => Boolean(s.imagenPortadaId),
  },
  {
    clave: 'galeria',
    puntos: 10,
    titulo: 'Galería con al menos 4 fotografías',
    falta: 'Sube más fotografías: la ficha luce con al menos cuatro',
    cumple: (s) => (s.galeria?.length ?? 0) >= 4,
  },
  {
    clave: 'textoAlternativo',
    puntos: 10,
    titulo: 'Fotografías con texto alternativo',
    falta: 'Hay fotografías sin texto alternativo: sin él, quien usa lector de pantalla no sabe qué muestran',
    // Una ficha sin ninguna fotografia no cumple: se estaria premiando la
    // ausencia de imagenes como si fuera accesibilidad.
    cumple: (s) => {
      const textos = [
        ...(s.imagenPortadaId ? [s.imagenPortada?.textoAlternativo] : []),
        ...(s.galeria ?? []).map((g) => g.media?.textoAlternativo),
      ]
      return textos.length > 0 && textos.every(Boolean)
    },
  },
  {
    clave: 'ubicacion',
    puntos: 12,
    titulo: 'Ubicación en el mapa',
    falta: 'Marca el punto en el mapa: sin coordenadas no se puede calcular la ruta',
    cumple: (s) => s.latitud != null && s.longitud != null,
  },
  {
    clave: 'direccion',
    puntos: 5,
    titulo: 'Dirección',
    falta: 'Escribe la dirección',
    cumple: (s) => Boolean(s.direccion),
  },
  {
    clave: 'contacto',
    puntos: 10,
    titulo: 'Contacto directo',
    falta: 'Añade un teléfono o un correo de contacto',
    cumple: (s) => Boolean(s.telefono || s.correo),
  },
  {
    clave: 'horarios',
    puntos: 10,
    titulo: 'Horarios de atención',
    falta: 'Carga los horarios: sin ellos el portal no puede decir si está abierto',
    cumple: (s) => Array.isArray(s.horarios) && s.horarios.length > 0,
  },
  {
    clave: 'seo',
    puntos: 5,
    titulo: 'Título y descripción para buscadores',
    falta: 'Escribe el título y la descripción de SEO',
    cumple: (s) => Boolean(s.seoTitulo && s.seoDescripcion),
  },
  {
    clave: 'atributos',
    puntos: 5,
    titulo: 'Datos propios de la categoría',
    falta: null, // Se redacta segun la categoria.
    cumple: (s, categoria) => {
      if (categoria === 'alojamiento') return Boolean(s.atributos?.rnt)
      if (categoria === 'gastronomia') {
        return Boolean(s.atributos?.tipoCocina && s.atributos?.rangoPrecio)
      }
      /// Las demas categorias no exigen atributos: se dan por cumplidos.
      return true
    },
    faltaSegunCategoria: {
      alojamiento: 'Registra el RNT del alojamiento',
      gastronomia: 'Indica el tipo de cocina y el rango de precio',
    },
  },
]

const textoPlano = (html) =>
  String(html ?? '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

/** Nivel legible del puntaje, como lo pinta la barra del panel. */
export function nivelDe(puntaje) {
  if (puntaje >= 90) return { nivel: 'completa', texto: 'Ficha completa' }
  if (puntaje >= 70) return { nivel: 'buena', texto: 'Casi lista' }
  if (puntaje >= 40) return { nivel: 'incompleta', texto: 'Incompleta' }
  return { nivel: 'inicial', texto: 'Apenas empezada' }
}

/**
 * Evalua una ficha.
 *
 * @param {object} sitio Ficha con galeria y categoria incluidas.
 * @returns {{puntaje:number, nivel:string, texto:string,
 *            cumplidos:Array, faltantes:Array}}
 */
export function evaluar(sitio) {
  const categoria = sitio.categoria?.slug
  const cumplidos = []
  const faltantes = []
  let puntaje = 0

  for (const regla of REGLAS) {
    if (regla.cumple(sitio, categoria)) {
      puntaje += regla.puntos
      cumplidos.push({ clave: regla.clave, titulo: regla.titulo, puntos: regla.puntos })
    } else {
      faltantes.push({
        clave: regla.clave,
        titulo: regla.titulo,
        texto: regla.faltaSegunCategoria?.[categoria] ?? regla.falta,
        puntos: regla.puntos,
      })
    }
  }

  /// Lo que mas suma va primero: el editor sabe por donde empezar.
  faltantes.sort((a, b) => b.puntos - a.puntos)

  return { puntaje, ...nivelDe(puntaje), cumplidos, faltantes }
}

/** Puntos totales que reparten las reglas. Debe ser 100. */
export const TOTAL_PUNTOS = REGLAS.reduce((suma, r) => suma + r.puntos, 0)
