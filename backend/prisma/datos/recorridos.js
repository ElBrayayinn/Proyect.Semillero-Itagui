/**
 * Los doce recorridos curados por la Secretaria. Los siete primeros vienen de
 * la vista "05 Recorridos"; el resto completa el catalogo que el diseno anuncia
 * con "Todos · 12".
 *
 * `paradas` referencia sitios por slug: el seed los resuelve a id.
 */

export const RECORRIDOS = [
  {
    slug: 'itagui-de-puertas-abiertas',
    nombre: 'Itagüí de puertas abiertas',
    tipo: 'CULTURAL',
    dificultad: 'BAJA',
    descripcion:
      '<p>Del atrio de la iglesia al taller de un maestro artesano, pasando por el Parque Obrero y la Casa de la Cultura. El recorrido clasico para entender la ciudad en una manana.</p><p>Siete paradas, tres cuadras de distancia entre cada una y un cierre para almorzar donde almuerzan los del barrio.</p>',
    duracionDeclaradaMinutos: 210,
    ofreceGuia: true,
    guiaDias: 'Sabados',
    guiaHora: '09:00',
    guiaCupoMaximo: 20,
    destacado: true,
    portada: 'valle-amanecer.png',
    seoTitulo: 'Itagüí de puertas abiertas: recorrido cultural guiado',
    seoDescripcion:
      'Siete paradas por el centro historico y obrero de Itagui en 3 h 30. Guia municipal gratuito los sabados a las 9 a. m.',
    paradas: [
      { sitio: 'parque-obrero-simon-bolivar', estancia: 25, notas: 'Punto de encuentro junto a la ceiba.' },
      { sitio: 'iglesia-nuestra-senora-del-rosario', estancia: 30, notas: 'Entrada libre fuera de misas.' },
      { sitio: 'casa-de-la-cultura', estancia: 40, notas: 'Suele haber ensayo de la banda municipal.' },
      { sitio: 'museo-del-artesano', estancia: 20, notas: 'Talabarteria, ebanisteria y fundicion.' },
      { sitio: 'bulevar-comercial-calle-51', estancia: 30, notas: 'Comercio popular y placa del festival.' },
      { sitio: 'teatro-municipal', estancia: 25, notas: 'Visita a la sala si no hay funcion.' },
      { sitio: 'zona-gastronomica-calle-50', estancia: 40, notas: 'Cierre: menu del dia por menos de 25.000.' },
    ],
  },
  {
    slug: 'la-ruta-del-sabor-sur',
    nombre: 'La ruta del sabor sur',
    tipo: 'GASTRONOMICO',
    dificultad: 'BAJA',
    descripcion:
      '<p>Cinco cocinas de barrio entre la calle 50 y Santa Maria: fritanga, panaderia de horno de lena, arepa de chocolo y el mejor cafe de la comuna 3.</p>',
    duracionDeclaradaMinutos: 165,
    destacado: true,
    portada: 'atardecer.png',
    seoTitulo: 'La ruta del sabor sur: recorrido gastronómico por Itagüí',
    seoDescripcion:
      'Cinco cocinas de barrio en 2 h 45: fritanga, panaderia de lena, arepa de chocolo y cafe de origen. Desde 30.000.',
    paradas: [
      { sitio: 'zona-gastronomica-calle-50', estancia: 40 },
      { sitio: 'fonda-la-cuadra', estancia: 45 },
      { sitio: 'mercado-de-santa-maria', estancia: 30 },
      { sitio: 'horno-de-santa-maria', estancia: 20 },
      { sitio: 'cafe-de-la-comuna-3', estancia: 30 },
    ],
  },
  {
    slug: 'verde-sobre-el-aburra',
    nombre: 'Verde sobre el Aburrá',
    tipo: 'NATURAL',
    dificultad: 'ALTA',
    descripcion:
      '<p>Subida al Alto de Manzanillo con mirador al valle, sendero de bosque nativo y regreso por el corregimiento. Se recomienda salir antes de las 8 de la manana.</p>',
    duracionDeclaradaMinutos: 300,
    destacado: true,
    portada: 'mirador.png',
    seoTitulo: 'Verde sobre el Aburrá: senderismo en El Manzanillo',
    seoDescripcion:
      'Cinco horas de sendero por el corregimiento El Manzanillo: Alto de Manzanillo, El Ajizal y quebrada. Dificultad alta.',
    paradas: [
      { sitio: 'sendero-el-ajizal', estancia: 60 },
      { sitio: 'alto-de-manzanillo', estancia: 60, notas: 'Sin servicios en la cima: sube con agua.' },
      { sitio: 'finca-hotel-el-mirador', estancia: 45, notas: 'Parada de almuerzo en el corregimiento.' },
      { sitio: 'quebrada-dona-maria', estancia: 45 },
    ],
  },
  {
    slug: 'domingo-en-ditaires',
    nombre: 'Domingo en Ditaires',
    tipo: 'CON_NINOS',
    dificultad: 'BAJA',
    descripcion:
      '<p>Piscinas, biblioteca, teatrino y helado en la calle 51. Todo a pie y con sombra.</p>',
    duracionDeclaradaMinutos: 240,
    portada: 'parque.png',
    seoTitulo: 'Domingo en Ditaires: plan con niños en Itagüí',
    seoDescripcion:
      'Cuatro horas con ninos en el Parque Ditaires: piscinas, biblioteca, teatrino y helado. Todo a pie y con sombra.',
    paradas: [
      { sitio: 'parque-ditaires', estancia: 90 },
      { sitio: 'unidad-deportiva-ditaires', estancia: 60 },
      { sitio: 'casa-ditaires', estancia: 20, notas: 'Prestamo de bicicletas para el parque.' },
      { sitio: 'mayorca-mega-plaza', estancia: 45 },
      { sitio: 'bulevar-comercial-calle-51', estancia: 25 },
    ],
  },
  {
    slug: 'itagui-industrial',
    nombre: 'Itagüí industrial',
    tipo: 'CULTURAL',
    dificultad: 'MEDIA',
    descripcion:
      '<p>Talleres, fabricas centenarias y el museo del artesano. Con visita guiada previa cita.</p>',
    duracionDeclaradaMinutos: 255,
    ofreceGuia: true,
    guiaDias: 'Miercoles y viernes',
    guiaHora: '10:00',
    guiaCupoMaximo: 15,
    portada: 'ciudad-valle.png',
    seoTitulo: 'Itagüí industrial: recorrido por el pasado obrero',
    seoDescripcion:
      'Talleres, fabricas centenarias y oficios tradicionales de Itagui en 4 h 15. Visita guiada con cita previa.',
    paradas: [
      { sitio: 'museo-del-artesano', estancia: 45 },
      { sitio: 'parque-obrero-simon-bolivar', estancia: 30 },
      { sitio: 'taller-51', estancia: 60, notas: 'Galpon industrial recuperado.' },
      { sitio: 'capilla-de-san-jose', estancia: 25 },
      { sitio: 'parque-del-artista', estancia: 35 },
      { sitio: 'quebrada-dona-maria', estancia: 40 },
    ],
  },
  {
    slug: 'centro-expres',
    nombre: 'Centro exprés',
    tipo: 'CORTO',
    dificultad: 'BAJA',
    descripcion:
      '<p>Para quien viene de paso: parque principal, iglesia y bulevar comercial en hora y media.</p>',
    duracionDeclaradaMinutos: 90,
    portada: 'calle-centro.png',
    seoTitulo: 'Centro exprés: Itagüí en hora y media',
    seoDescripcion:
      'Parque principal, iglesia parroquial y bulevar comercial en 1 h 30. El recorrido para quien viene de paso.',
    paradas: [
      { sitio: 'parque-obrero-simon-bolivar', estancia: 20 },
      { sitio: 'iglesia-nuestra-senora-del-rosario', estancia: 25 },
      { sitio: 'bulevar-comercial-calle-51', estancia: 30 },
    ],
  },
  {
    slug: 'sin-escalones',
    nombre: 'Sin escalones',
    tipo: 'ACCESIBLE',
    dificultad: 'BAJA',
    descripcion:
      '<p>Ruta plana, con rampas y banos accesibles en cada parada. Apta para silla de ruedas.</p>',
    duracionDeclaradaMinutos: 120,
    destacado: true,
    portada: 'quebrada.png',
    seoTitulo: 'Sin escalones: recorrido accesible por Itagüí',
    seoDescripcion:
      'Cinco paradas con rampas y banos accesibles, sobre terreno plano. Apta para silla de ruedas. Dos horas.',
    paradas: [
      { sitio: 'parque-obrero-simon-bolivar', estancia: 25 },
      { sitio: 'casa-de-la-cultura', estancia: 30 },
      { sitio: 'museo-del-artesano', estancia: 25 },
      { sitio: 'bulevar-comercial-calle-51', estancia: 20 },
      { sitio: 'parque-ditaires', estancia: 40 },
    ],
  },
  {
    slug: 'amanecer-en-el-manzanillo',
    nombre: 'Amanecer en El Manzanillo',
    tipo: 'NATURAL',
    dificultad: 'MEDIA',
    descripcion:
      '<p>Salida a las cinco de la manana para ver amanecer sobre el valle, desayuno de finca y bajada por el sendero.</p>',
    duracionDeclaradaMinutos: 270,
    ofreceGuia: true,
    guiaDias: 'Domingos',
    guiaHora: '05:00',
    guiaCupoMaximo: 12,
    portada: 'valle-neblina.png',
    seoTitulo: 'Amanecer en El Manzanillo, Itagüí',
    seoDescripcion:
      'Salida de madrugada al Alto de Manzanillo para ver amanecer sobre el Valle de Aburra, con desayuno de finca.',
    paradas: [
      { sitio: 'alto-de-manzanillo', estancia: 75 },
      { sitio: 'finca-hotel-el-mirador', estancia: 60 },
      { sitio: 'sendero-el-ajizal', estancia: 75 },
    ],
  },
  {
    slug: 'itagui-en-bicicleta',
    nombre: 'Itagüí en bicicleta',
    tipo: 'DEPORTIVO',
    dificultad: 'MEDIA',
    descripcion:
      '<p>Ocho kilometros de ciclorruta segregada de norte a sur, con parada en el parque lineal y regreso por Ditaires.</p>',
    duracionDeclaradaMinutos: 150,
    portada: 'ciudad-valle.png',
    seoTitulo: 'Itagüí en bicicleta: ruta por la ciclorruta de la 52',
    seoDescripcion:
      'Ocho kilometros de bicicarril segregado con parada en el parque lineal y en Ditaires. Dos horas y media.',
    paradas: [
      { sitio: 'ciclorruta-carrera-52', estancia: 30 },
      { sitio: 'quebrada-dona-maria', estancia: 40 },
      { sitio: 'parque-ditaires', estancia: 45 },
      { sitio: 'unidad-deportiva-ditaires', estancia: 30 },
    ],
  },
  {
    slug: 'patrimonio-en-dos-horas',
    nombre: 'Patrimonio en dos horas',
    tipo: 'CULTURAL',
    dificultad: 'BAJA',
    descripcion:
      '<p>Los tres bienes de interes cultural del municipio y el museo que guarda sus oficios.</p>',
    duracionDeclaradaMinutos: 120,
    portada: 'patrimonio.png',
    seoTitulo: 'Patrimonio de Itagüí en dos horas',
    seoDescripcion:
      'Los bienes de interes cultural de Itagui en un recorrido corto: iglesia parroquial, capilla de San Jose y museo.',
    paradas: [
      { sitio: 'iglesia-nuestra-senora-del-rosario', estancia: 30 },
      { sitio: 'capilla-de-san-jose', estancia: 25 },
      { sitio: 'museo-del-artesano', estancia: 40 },
    ],
  },
  {
    slug: 'noche-de-calle-50',
    nombre: 'Noche de calle 50',
    tipo: 'GASTRONOMICO',
    dificultad: 'BAJA',
    descripcion:
      '<p>El corredor gastronomico despues de las siete: fritanga, cocina de autor y cierre en el atrio.</p>',
    duracionDeclaradaMinutos: 180,
    portada: 'noche.png',
    seoTitulo: 'Noche de calle 50: cena y ambiente en Itagüí',
    seoDescripcion:
      'El corredor gastronomico de Itagui despues de las siete: fritanga, cocina de autor y cierre en el atrio.',
    paradas: [
      { sitio: 'zona-gastronomica-calle-50', estancia: 50 },
      { sitio: 'taller-51', estancia: 70 },
      { sitio: 'parque-obrero-simon-bolivar', estancia: 30 },
    ],
  },
  {
    slug: 'compras-y-mercado',
    nombre: 'Compras y mercado',
    tipo: 'CORTO',
    dificultad: 'BAJA',
    descripcion:
      '<p>Del comercio popular del bulevar al centro comercial, con parada en la plaza de mercado.</p>',
    duracionDeclaradaMinutos: 165,
    portada: 'mercado.png',
    seoTitulo: 'Compras y mercado en Itagüí',
    seoDescripcion:
      'Bulevar de la calle 51, plaza de mercado de Santa Maria y Mayorca Mega Plaza en un recorrido de tarde.',
    paradas: [
      { sitio: 'bulevar-comercial-calle-51', estancia: 45 },
      { sitio: 'mercado-de-santa-maria', estancia: 40 },
      { sitio: 'mayorca-mega-plaza', estancia: 60 },
    ],
  },
]
