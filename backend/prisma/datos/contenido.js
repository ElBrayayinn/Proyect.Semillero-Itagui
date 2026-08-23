/**
 * Contenido editorial administrable. Nada de esto puede quedar quemado en el
 * frontend: sale por `/api/conoce` y `/api/configuracion/publica`.
 */

import { COMUNAS } from './catalogos.js'

/** Bloques de la vista "Conoce Itagui" (09). */
export const CONOCE = [
  {
    bloque: 'portada',
    orden: 0,
    datos: {
      antetitulo: 'Conoce Itagüí',
      titulo: 'La ciudad industriosa',
      subtitulo: 'De hacienda tabacalera a motor del Aburrá Sur',
      imagen: 'valle-neblina.png',
    },
  },
  {
    bloque: 'historia',
    orden: 1,
    datos: {
      parrafos: [
        'Itagüí se fundó en 1743 alrededor de una capilla doctrinera y unas tierras de tabaco. Dos siglos después, la llegada del ferrocarril y de las primeras textileras la convirtieron en la ciudad más densamente poblada de Colombia.',
        'Ese pasado obrero explica el carácter del municipio: barrios que crecieron alrededor de las fábricas, una tradición sindical fuerte, cocina de fonda y una relación práctica con el espacio público. Hoy la ciudad reconvierte galpones en centros culturales sin perder el ruido de los talleres.',
      ],
    },
  },
  {
    bloque: 'cifras',
    orden: 2,
    datos: {
      items: [
        { valor: '1743', etiqueta: 'Año de fundación' },
        { valor: '21,09 km²', etiqueta: 'Extensión total' },
        { valor: '1.550 m', etiqueta: 'Altitud media' },
        { valor: '21 °C', etiqueta: 'Temperatura promedio' },
      ],
    },
  },
  {
    bloque: 'hitos',
    orden: 3,
    datos: {
      items: [
        {
          anio: '1743',
          titulo: 'Capilla doctrinera',
          texto: 'Se erige la primera capilla en el valle de Ithagui, alrededor de tierras de tabaco.',
          imagen: 'valle-amanecer.png',
        },
        {
          anio: '1832',
          titulo: 'Municipio',
          texto: 'Itagüí se separa de Medellín y se convierte en distrito parroquial propio.',
          imagen: 'sur-tarde.png',
        },
        {
          anio: '1930',
          titulo: 'Las textileras',
          texto: 'La industria textil y los talleres metalmecánicos definen los barrios obreros.',
          imagen: 'noche.png',
        },
        {
          anio: '1995',
          titulo: 'Llega el metro',
          texto: 'La estación Itagüí conecta el municipio con todo el valle en quince minutos.',
          imagen: 'ciudad-valle.png',
        },
        {
          anio: '2019',
          titulo: 'Ciudad de eventos',
          texto: 'Ditaires se consolida como plaza cultural y el municipio abre su inventario turístico.',
          imagen: 'valle-neblina.png',
        },
      ],
    },
  },
  {
    bloque: 'comunas',
    orden: 4,
    datos: { items: COMUNAS.map((c) => ({ titulo: c.nombre, texto: c.texto })) },
  },
  {
    bloque: 'datos-utiles',
    orden: 5,
    datos: {
      items: [
        {
          icono: 'calendar',
          titulo: 'Cuándo venir',
          texto:
            'Agosto por el Festival de las Flores y diciembre por los alumbrados. Enero y febrero son los meses más secos.',
        },
        {
          icono: 'bus',
          titulo: 'Cómo moverse',
          texto:
            'Metro línea A hasta estación Itagüí, buses alimentadores y ciclorruta sobre la carrera 52. El centro se camina.',
        },
        {
          icono: 'info',
          titulo: 'Datos prácticos',
          texto:
            'Línea única de emergencias 123. Punto de información turística en la carrera 51 con calle 51, de 8 a 5.',
        },
      ],
    },
  },
]

/** Enlaces del pie de pagina y textos legales, tambien administrables. */
export const PIE_DE_PAGINA = [
  {
    bloque: 'enlaces',
    orden: 0,
    datos: {
      columnas: [
        {
          titulo: 'Descubre',
          enlaces: [
            { texto: 'Sitios de interés', url: '/sitios' },
            { texto: 'Recorridos', url: '/recorridos' },
            { texto: 'Agenda cultural', url: '/agenda' },
            { texto: 'Dónde dormir y comer', url: '/dormir-y-comer' },
          ],
        },
        {
          titulo: 'Planifica',
          enlaces: [
            { texto: 'Planea tu visita', url: '/planea' },
            { texto: 'Mapa del municipio', url: '/mapa' },
            { texto: 'Galería', url: '/galeria' },
            { texto: 'Conoce Itagüí', url: '/conoce' },
          ],
        },
        {
          titulo: 'Trámites',
          enlaces: [
            { texto: 'Registrar un sitio', url: '/registrar' },
            { texto: 'Contacto y PQRS', url: '/contacto' },
            { texto: 'Panel administrativo', url: '/admin/acceso' },
            { texto: 'Mapa del sitio', url: '/mapa-del-sitio' },
          ],
        },
      ],
    },
  },
  {
    bloque: 'legal',
    orden: 1,
    datos: {
      textos: [
        {
          titulo: 'Tratamiento de datos personales',
          cuerpo:
            'Los datos suministrados en solicitudes, PQRS y aportes fotográficos se tratan conforme a la Ley 1581 de 2012 y al Decreto 1377 de 2013, con la finalidad exclusiva de atender el trámite correspondiente.',
        },
        {
          titulo: 'Condiciones de uso',
          cuerpo:
            'La información del inventario turístico es de carácter informativo. Horarios y tarifas pueden variar; se recomienda confirmar con cada establecimiento antes de la visita.',
        },
      ],
    },
  },
]

/** Valores iniciales de la tabla de configuracion. */
export const CONFIGURACION = [
  {
    clave: 'datosInstitucionales',
    tipo: 'json',
    publica: true,
    descripcion: 'Nombre del portal, dependencia responsable y datos de contacto.',
    valor: {
      nombrePortal: 'Turismo Itagüí',
      dependencia: 'Secretaría de Desarrollo Económico — Dirección de Turismo',
      correo: 'turismo@itagui.gov.co',
      telefono: '(604) 373 76 76 ext. 1420',
      direccion: 'Carrera 51 n.º 51-55, Centro Administrativo Municipal',
      horarioAtencion: 'Lunes a viernes de 8:00 a. m. a 5:00 p. m.',
      nit: '890980093-2',
    },
  },
  {
    clave: 'mostrarAbiertoAhora',
    tipo: 'booleano',
    publica: true,
    descripcion: 'Calcula y muestra si cada sitio está abierto en este momento.',
    valor: true,
  },
  {
    clave: 'permitirResenas',
    tipo: 'booleano',
    publica: true,
    descripcion: 'Habilita el envío de reseñas de visitantes, sujetas a moderación.',
    valor: true,
  },
  {
    clave: 'registroPublicoHabilitado',
    tipo: 'booleano',
    publica: true,
    descripcion: 'Permite que un comercio solicite su registro en el inventario.',
    valor: true,
  },
  {
    clave: 'versionInglesActiva',
    tipo: 'booleano',
    publica: true,
    descripcion: 'Publica la versión en inglés del portal.',
    valor: false,
  },
  {
    clave: 'modoMantenimiento',
    tipo: 'booleano',
    publica: true,
    descripcion: 'Responde 503 en todas las rutas públicas mientras esté activo.',
    valor: false,
  },
  {
    clave: 'avisoMantenimiento',
    tipo: 'texto',
    publica: true,
    descripcion: 'Mensaje que se muestra durante el modo mantenimiento.',
    valor: 'Estamos actualizando el portal. Vuelve en unos minutos.',
  },
  {
    clave: 'cartografia',
    tipo: 'json',
    publica: true,
    descripcion: 'Capa base del mapa y encuadre inicial sobre el municipio.',
    valor: {
      /// La capa del IGAC (mapabase_web) devuelve 404: la carpeta no existe en
      /// su servidor (confirmado, ver RECOMENDACION-MAPAS.md). Se reemplaza por
      /// las teselas de CARTO que ya usa Turismo-Arcgis: livianas, sin cuota de
      /// ArcGIS, y consistentes con la ruta trazada por el mismo proveedor de
      /// rutas. Se declara aquí para que cambiar de capa base no obligue a
      /// tocar el frontend.
      capaBase: 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png',
      atribucion:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
      /// Respaldo si CARTO no responde.
      capaRespaldo: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
      atribucionRespaldo: '© OpenStreetMap',
      centro: { lat: 6.1719, lng: -75.6115 },
      zoom: 14,
      zoomMinimo: 11,
      zoomMaximo: 19,
    },
  },
  {
    clave: 'integraciones',
    tipo: 'json',
    publica: false,
    descripcion: 'Estado de las integraciones externas.',
    valor: {
      cartografiaIGAC: { activa: true, nota: 'Capa base del mapa municipal' },
      analitica: { activa: true, nota: 'Registro propio, sin terceros' },
      boletin: { activa: true, nota: 'Envío semanal los jueves' },
      ventanillaUnica: { activa: false, nota: 'Pendiente de convenio con la Secretaría TIC' },
    },
  },
  {
    clave: 'seo',
    tipo: 'json',
    publica: true,
    descripcion: 'Metadatos por defecto del portal para buscadores y redes.',
    valor: {
      tituloPorDefecto: 'Turismo Itagüí — Guía oficial del municipio',
      descripcionPorDefecto:
        'Sitios de interés, recorridos, agenda cultural y planificador de visita del municipio de Itagüí, Antioquia.',
      imagenPorDefecto: '/assets/valle-amanecer.png',
      twitter: '@ItaguiOficial',
      idiomaPrincipal: 'es-CO',
    },
  },
]

/** Plantillas que el panel ofrece al responder una PQRS. */
export const PLANTILLAS_RESPUESTA = [
  {
    nombre: 'Servicio temporalmente suspendido',
    tipoAplicable: 'RECLAMO',
    cuerpo:
      'Cordial saludo, {{nombre}}.\n\nEn atención a su comunicación con radicado {{radicado}}, le informamos que el servicio referido se encuentra temporalmente suspendido por labores de mantenimiento. Estimamos su restablecimiento para {{fecha}}.\n\nAgradecemos su comprensión.\n\nDirección de Turismo — Alcaldía de Itagüí',
  },
  {
    nombre: 'Traslado a otra dependencia',
    tipoAplicable: null,
    cuerpo:
      'Cordial saludo, {{nombre}}.\n\nSu comunicación con radicado {{radicado}} fue trasladada a {{dependencia}} por corresponder a su competencia, conforme al artículo 21 de la Ley 1755 de 2015. Dicha dependencia le dará respuesta dentro del término legal.\n\nDirección de Turismo — Alcaldía de Itagüí',
  },
  {
    nombre: 'Respuesta a petición de información',
    tipoAplicable: 'PETICION',
    cuerpo:
      'Cordial saludo, {{nombre}}.\n\nEn respuesta a su petición con radicado {{radicado}}, nos permitimos informar lo siguiente:\n\n{{respuesta}}\n\nQuedamos atentos a cualquier inquietud adicional.\n\nDirección de Turismo — Alcaldía de Itagüí',
  },
  {
    nombre: 'Agradecimiento por felicitación',
    tipoAplicable: 'FELICITACION',
    cuerpo:
      'Cordial saludo, {{nombre}}.\n\nAgradecemos su mensaje con radicado {{radicado}}. Compartimos su reconocimiento con el equipo responsable; comentarios como el suyo orientan el trabajo de la dependencia.\n\nDirección de Turismo — Alcaldía de Itagüí',
  },
  {
    nombre: 'Solicitud de información adicional',
    tipoAplicable: 'QUEJA',
    cuerpo:
      'Cordial saludo, {{nombre}}.\n\nPara continuar con el trámite de su queja con radicado {{radicado}} requerimos información adicional: {{solicitud}}. Puede responder a este mismo correo dentro de los diez días hábiles siguientes.\n\nDirección de Turismo — Alcaldía de Itagüí',
  },
]

/**
 * Bloques de la portada (01).
 *
 * Aqui vive todo el texto de la vista con mas contenido escrito del portal.
 * Las cifras que el sistema puede contar —sitios, eventos, recorridos— se
 * declaran solo con su `clave`: el service las reemplaza por el conteo real, y
 * un numero en esta lista seria un numero desactualizado.
 */
export const PORTADA = [
  {
    bloque: 'anuncios',
    orden: 0,
    datos: [
      {
        etiqueta: 'Anuncio · Festival de las Flores',
        titulo: 'Itagüí florece',
        resalte: 'todo el año',
        imagen: '/assets/sur-tarde.png',
        alt: 'Atardecer sobre el sur del Valle de Aburrá',
        enlace: '/agenda',
      },
      {
        etiqueta: 'Anuncio · Ditaires abre de noche',
        titulo: 'Un parque',
        resalte: 'a media luz',
        imagen: '/assets/parque.png',
        alt: 'Sendero arbolado del Parque Ditaires al amanecer',
        enlace: '/sitios/parque-ditaires',
      },
      {
        etiqueta: 'Anuncio · Ruta del sabor',
        titulo: 'La calle 50',
        resalte: 'sabe distinto',
        imagen: '/assets/atardecer.png',
        alt: 'Zona gastronómica de la calle 50 al atardecer',
        enlace: '/recorridos',
      },
    ],
  },
  {
    bloque: 'presentacion',
    orden: 1,
    datos: {
      titulo: 'Una ciudad corta, densa y con carácter',
      parrafos: [
        'Itagüí es el corazón industrial del sur del Valle de Aburrá: veintiún kilómetros cuadrados donde caben talleres centenarios, parques que no descansan y una cocina de barrio que se volvió destino.',
        'A quince minutos de Medellín en metro, se recorre entera en un día y se disfruta mejor en dos. Aquí encontrarás los sitios registrados por la Alcaldía, la agenda cultural del mes y recorridos ya armados para que no improvises.',
      ],
    },
  },
  {
    bloque: 'cifras',
    orden: 2,
    datos: [
      { clave: 'habitantes', valor: '281 mil', texto: 'Habitantes' },
      { clave: 'sitios' },
      { clave: 'eventos' },
      { clave: 'comunas', valor: '6', texto: 'Comunas y un corregimiento' },
    ],
  },
  {
    bloque: 'pasos',
    orden: 3,
    datos: [
      {
        numero: '01',
        icono: 'pin',
        titulo: 'Elige tu zona',
        texto: 'Centro, Ditaires o el corregimiento El Manzanillo. Cada zona tiene su ritmo.',
      },
      {
        numero: '02',
        icono: 'route',
        titulo: 'Arma tu recorrido',
        texto: 'Toma uno curado por la Alcaldía o encadena los sitios que te interesan.',
      },
      {
        numero: '03',
        icono: 'calendar',
        titulo: 'Revisa la agenda',
        texto: 'Ferias, conciertos y mercados campesinos que cambian cada semana.',
      },
      {
        numero: '04',
        icono: 'share',
        titulo: 'Comparte',
        texto: 'Envía tu recorrido a quien te acompaña y califica los sitios al terminar.',
      },
    ],
  },
  {
    bloque: 'aliados',
    orden: 4,
    datos: [
      'Alcaldía de Itagüí',
      'Área Metropolitana',
      'Cámara de Comercio Aburrá Sur',
      'Metro de Medellín',
      'Cotelco Antioquia',
      'Fenalco',
    ],
  },
]
