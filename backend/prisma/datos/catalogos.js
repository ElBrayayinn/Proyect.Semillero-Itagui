/**
 * Catalogos base: categorias del inventario, division territorial y el banco de
 * imagenes. Los nombres y textos salen del diseno aprobado.
 */

export const CATEGORIAS = [
  {
    slug: 'parques',
    nombre: 'Parques',
    descripcion: 'Espacio publico, zonas verdes y plazas civicas del municipio.',
    icono: 'tree',
    color: '#2E7D32',
    orden: 1,
  },
  {
    slug: 'patrimonio',
    nombre: 'Patrimonio',
    descripcion: 'Bienes de interes cultural, templos y arquitectura historica.',
    icono: 'landmark',
    color: '#8D6E63',
    orden: 2,
  },
  {
    slug: 'cultura',
    nombre: 'Cultura',
    descripcion: 'Museos, teatros, casas de la cultura y salas de exposicion.',
    icono: 'palette',
    color: '#6A1B9A',
    orden: 3,
  },
  {
    slug: 'gastronomia',
    nombre: 'Gastronomia',
    descripcion: 'Restaurantes, panaderias, cafes y zonas de cocina de barrio.',
    icono: 'utensils',
    color: '#D84315',
    orden: 4,
  },
  {
    slug: 'naturaleza',
    nombre: 'Naturaleza',
    descripcion: 'Senderos, miradores, quebradas y el corregimiento rural.',
    icono: 'mountain',
    color: '#1B5E20',
    orden: 5,
  },
  {
    slug: 'compras',
    nombre: 'Compras',
    descripcion: 'Centros comerciales, bulevares y comercio popular.',
    icono: 'shopping-bag',
    color: '#0277BD',
    orden: 6,
  },
  {
    slug: 'deporte',
    nombre: 'Deporte',
    descripcion: 'Escenarios deportivos, ciclorrutas y unidades recreativas.',
    icono: 'activity',
    color: '#EF6C00',
    orden: 7,
  },
  {
    slug: 'alojamiento',
    nombre: 'Alojamiento',
    descripcion: 'Hoteles, hostales y fincas con registro nacional de turismo.',
    icono: 'bed',
    color: '#00838F',
    orden: 8,
  },
]

/**
 * Division territorial tal como la describe la vista "Conoce Itagui". Se usa
 * para poblar el filtro de comuna y el bloque editorial de la pagina.
 */
export const COMUNAS = [
  {
    nombre: 'Comuna 1 · Centro',
    texto: 'Parque principal, iglesia, alcaldia y el bulevar comercial de la calle 51.',
  },
  {
    nombre: 'Comuna 2 · San Pio',
    texto: 'Barrios obreros, talleres de confeccion y la capilla de San Jose.',
  },
  {
    nombre: 'Comuna 3 · Santa Maria',
    texto: 'Panaderias de horno de lena, mercado de barrio y el mejor cafe del municipio.',
  },
  {
    nombre: 'Comuna 4 · Ditaires',
    texto: 'El parque mas grande, el complejo acuatico y la zona de eventos.',
  },
  {
    nombre: 'Comuna 5 · Simon Bolivar',
    texto: 'Zona industrial consolidada y corredor de la carrera 52 hacia el sur.',
  },
  {
    nombre: 'Comuna 6 · El Progreso',
    texto: 'Mayorca, la variante de Caldas y el acceso sur al Valle de Aburra.',
  },
  {
    nombre: 'Corregimiento El Manzanillo',
    texto: 'Zona rural: senderos, floricultores, miradores y aire frio.',
  },
]

/**
 * Banco de imagenes. Los archivos viven en `frontend/public/assets`, por eso la
 * URL es relativa al portal: al migrar a S3 solo cambia este prefijo.
 */
export const IMAGENES = [
  { archivo: 'parque.png', alt: 'Sendero arbolado del Parque Ditaires al amanecer', categoria: 'parques' },
  { archivo: 'valle-amanecer.png', alt: 'Valle de Aburra al amanecer desde Itagui', categoria: 'paisaje' },
  { archivo: 'valle-neblina.png', alt: 'Neblina sobre el valle vista desde el Manzanillo', categoria: 'paisaje' },
  { archivo: 'mirador.png', alt: 'Mirador del Alto de Manzanillo sobre el valle', categoria: 'naturaleza' },
  { archivo: 'atardecer.png', alt: 'Atardecer sobre la zona gastronomica de la calle 50', categoria: 'gastronomia' },
  { archivo: 'ciudad-valle.png', alt: 'Vista aerea del casco urbano de Itagui', categoria: 'ciudad' },
  { archivo: 'sur-tarde.png', alt: 'Tarde en el sur del Valle de Aburra', categoria: 'ciudad' },
  { archivo: 'noche.png', alt: 'Atrio de la iglesia iluminado de noche', categoria: 'cultura' },
  { archivo: 'bosque.png', alt: 'Bosque nativo del sendero El Ajizal', categoria: 'naturaleza' },
  { archivo: 'quebrada.png', alt: 'Quebrada Dona Maria a su paso por el corregimiento', categoria: 'naturaleza' },
  { archivo: 'agua.png', alt: 'Complejo acuatico del Parque Ditaires', categoria: 'deporte' },
  { archivo: 'lluvia.png', alt: 'Lluvia sobre las zonas verdes de Ditaires', categoria: 'parques' },
  { archivo: 'calle-centro.png', alt: 'Bulevar comercial de la calle 51', categoria: 'compras' },
  { archivo: 'mercado.png', alt: 'Puestos del mercado campesino de Santa Maria', categoria: 'gastronomia' },
  { archivo: 'patrimonio.png', alt: 'Fachada de la Iglesia Nuestra Senora del Rosario', categoria: 'patrimonio' },
  { archivo: 'interior.png', alt: 'Sala de exposiciones de la Casa de la Cultura', categoria: 'cultura' },

  // --- Fotografías reales (Wikimedia Commons) ------------------------------
  // A diferencia del resto del banco (ilustraciones genéricas de la Alcaldía),
  // estas sí son del lugar real y traen su propia licencia: no pueden llevar
  // el crédito genérico ni marcarse como kit de prensa de libre uso.
  {
    archivo: 'https://upload.wikimedia.org/wikipedia/commons/3/37/Parque_Ditaires.jpg',
    esUrlExterna: true,
    alt: 'Toboganes del complejo acuático del Parque Ditaires',
    categoria: 'parques',
    credito: 'John Jairo Estrada, CC BY-SA 2.0, vía Wikimedia Commons',
    anio: 2007,
    esKitPrensa: false,
    mimeType: 'image/jpeg',
  },
  {
    archivo: 'https://upload.wikimedia.org/wikipedia/commons/0/03/Iglesia_Nuestra_Se%C3%B1ora_del_Rosario-Itagui.JPG',
    esUrlExterna: true,
    alt: 'Fachada de la Iglesia Nuestra Señora del Rosario de Itagüí',
    categoria: 'patrimonio',
    credito: 'SajoR, CC BY-SA 3.0, vía Wikimedia Commons',
    anio: 2008,
    esKitPrensa: false,
    mimeType: 'image/jpeg',
  },
  {
    archivo: 'https://upload.wikimedia.org/wikipedia/commons/c/cb/El_Obrero_de_Maestro_Octavio_Montoya.JPG',
    esUrlExterna: true,
    alt: 'Monumento «El Obrero», de Octavio Montoya, en el Parque Obrero de Itagüí',
    categoria: 'parques',
    credito: 'SajoR, CC BY-SA 2.5, vía Wikimedia Commons',
    anio: 2008,
    esKitPrensa: false,
    mimeType: 'image/jpeg',
  },
  {
    archivo: 'https://upload.wikimedia.org/wikipedia/commons/5/55/Estadio_de_Ditaires.JPG',
    esUrlExterna: true,
    alt: 'Estadio Metropolitano dentro del complejo Ditaires',
    categoria: 'deporte',
    credito: 'Futbolero, CC BY-SA 2.5 CO, vía Wikimedia Commons',
    anio: 2010,
    esKitPrensa: false,
    mimeType: 'image/jpeg',
  },
]

/** Colecciones del panel de multimedia. */
export const COLECCIONES = [
  { nombre: 'Kit de prensa 2026', descripcion: 'Imagenes en alta resolucion para medios.', portada: 'valle-amanecer.png' },
  { nombre: 'Festival de las Flores', descripcion: 'Cobertura del festival de agosto.', portada: 'sur-tarde.png' },
  { nombre: 'Inventario turistico', descripcion: 'Fotografia oficial de las fichas de sitio.', portada: 'parque.png' },
]
