/**
 * Estructura de la navegación.
 *
 * El árbol —qué grupos hay y qué cuelga de cada uno— es arquitectura del
 * portal y vive aquí. Lo que no vive aquí son las cifras: «124 sitios» escrito
 * a mano fue verdad un día y hoy sería mentira. Los conteos llegan de
 * `/api/configuracion/publica` y se inyectan con `conCifras`.
 */

/** Clave que `conCifras` reemplaza por el total real. */
const CIFRA = {
  SITIOS: 'sitios',
  RECORRIDOS: 'recorridos',
  EVENTOS_PROXIMOS: 'eventosProximos',
}

export const NAV = [
  {
    label: 'Itagüí',
    to: '/conoce',
    ancho: 280,
    items: [
      { to: '/conoce', titulo: 'Conoce Itagüí', nota: 'Historia, cifras y comunas' },
      { to: '/galeria', titulo: 'Galería', nota: 'Fotografía y video del municipio' },
      {
        to: '/dormir-y-comer',
        titulo: 'Dónde dormir y comer',
        nota: 'Hoteles y restaurantes con RNT',
      },
      { to: '/mapa-del-sitio', titulo: 'Mapa del sitio', nota: 'Todas las secciones del portal' },
    ],
  },
  {
    label: 'Sitios',
    to: '/sitios',
    ancho: 300,
    items: [
      { to: '/sitios', titulo: 'Todos los sitios', cifra: CIFRA.SITIOS, inline: true },
      { to: '/mapa', titulo: 'Mapa interactivo', nota: 'Explorar por zona' },
      { to: '/recorridos', titulo: 'Recorridos', cifra: CIFRA.RECORRIDOS, inline: true },
      { to: '/planea', titulo: 'Planea tu visita', nota: 'Arma tu propio itinerario' },
      { to: '/mi-recorrido', titulo: 'Mi recorrido', nota: 'Tus paradas guardadas' },
    ],
    pie: { to: '/menu', titulo: 'Ver el menú completo' },
  },
  {
    label: 'Agenda',
    to: '/agenda',
    ancho: 290,
    items: [
      { to: '/agenda', titulo: 'Lo que viene', cifra: CIFRA.EVENTOS_PROXIMOS, inline: true },
      { to: '/agenda?categoria=MUSICA', titulo: 'Música', nota: 'Conciertos y trova' },
      { to: '/agenda?categoria=FERIA', titulo: 'Ferias y mercados', nota: 'Mercado campesino y más' },
      { to: '/agenda?categoria=INFANTIL', titulo: 'Para niños', nota: 'Talleres y actividades' },
    ],
  },
  {
    label: 'Contacto',
    to: '/contacto',
    ancho: 280,
    alineado: 'derecha',
    items: [
      { to: '/contacto', titulo: 'Contacto y PQRS', nota: 'Radica tu solicitud en línea' },
      { to: '/consulta', titulo: 'Consultar un trámite', nota: 'Estado de tu PQRS o registro' },
      { to: '/registrar', titulo: 'Registrar un sitio', nota: 'Para comercios y prestadores' },
      { to: '/buscar', titulo: 'Buscar en el portal', nota: 'Sitios, eventos y recorridos' },
      { to: '/mapa-del-sitio', titulo: 'Mapa del sitio', nota: 'Todo lo que hay aquí' },
    ],
    pie: { to: '/admin/acceso', titulo: 'Panel administrativo', icon: 'settings' },
  },
]

/**
 * Devuelve el menú con los conteos reales puestos en su sitio.
 * @param {{sitios:number, recorridos:number, eventos:number}|null|undefined} totales
 */
export function conCifras(totales) {
  if (!totales) {
    /// Sin conteos, el enlace pierde el número pero no deja de funcionar.
    return NAV.map((grupo) => ({
      ...grupo,
      items: grupo.items.map(({ cifra, ...item }) => (cifra ? { ...item, inline: false } : item)),
    }))
  }

  return NAV.map((grupo) => ({
    ...grupo,
    items: grupo.items.map((item) =>
      item.cifra ? { ...item, nota: String(totales[item.cifra] ?? '') } : item,
    ),
  }))
}

/** Secciones del mapa del sitio (vista 16). */
export const MAPA_SITIO = [
  {
    grupo: 'Descubrir',
    enlaces: [
      { to: '/', label: 'Portada' },
      { to: '/sitios', label: 'Todos los sitios' },
      { to: '/mapa', label: 'Mapa interactivo' },
      { to: '/galeria', label: 'Galería' },
      { to: '/conoce', label: 'Conoce Itagüí' },
    ],
  },
  {
    grupo: 'Planear',
    enlaces: [
      { to: '/recorridos', label: 'Recorridos' },
      { to: '/planea', label: 'Planea tu visita' },
      { to: '/mi-recorrido', label: 'Mi recorrido' },
      { to: '/dormir-y-comer', label: 'Dónde dormir y comer' },
    ],
  },
  {
    grupo: 'Agenda',
    enlaces: [
      { to: '/agenda', label: 'Agenda del mes' },
      { to: '/agenda?categoria=MUSICA', label: 'Conciertos y trova' },
      { to: '/agenda?categoria=FERIA', label: 'Ferias y mercados' },
    ],
  },
  {
    grupo: 'Trámites',
    enlaces: [
      { to: '/contacto', label: 'Contacto y PQRS' },
      { to: '/consulta', label: 'Consultar un trámite' },
      { to: '/registrar', label: 'Registrar un sitio' },
      { to: '/buscar', label: 'Buscar en el portal' },
    ],
  },
]

/**
 * Menú lateral del panel.
 *
 * `capacidad` decide si la entrada se dibuja: un Verificador no debería ver la
 * pestaña de Usuarios ni la de Configuración, aunque la ruta le respondiera 403
 * al entrar. Ofrecer una puerta cerrada es peor que no ofrecerla.
 */
export const ADMIN_NAV = [
  { key: 'resumen', to: '/admin', label: 'Resumen', icon: 'dashboard', end: true, capacidad: 'panel.ver' },
  { key: 'anuncios', to: '/admin/anuncios', label: 'Anuncios de portada', icon: 'layers', capacidad: 'panel.ver' },
  { key: 'sitios', to: '/admin/sitios', label: 'Sitios', icon: 'pin', capacidad: 'panel.ver' },
  { key: 'solicitudes', to: '/admin/solicitudes', label: 'Solicitudes', icon: 'file', capacidad: 'solicitudes.ver' },
  { key: 'eventos', to: '/admin/eventos', label: 'Eventos', icon: 'calendar', capacidad: 'panel.ver' },
  { key: 'recorridos', to: '/admin/recorridos', label: 'Recorridos', icon: 'route', capacidad: 'panel.ver' },
  { key: 'contenido', to: '/admin/contenido', label: 'Contenido', icon: 'edit', capacidad: 'panel.ver' },
  { key: 'multimedia', to: '/admin/multimedia', label: 'Multimedia', icon: 'image', capacidad: 'media.escribir' },
  { key: 'pqrs', to: '/admin/pqrs', label: 'PQRS', icon: 'ticket', capacidad: 'pqrs.ver' },
  { key: 'moderacion', to: '/admin/moderacion', label: 'Moderación', icon: 'star', capacidad: 'resenas.moderar' },
  { separador: true },
  { key: 'estadisticas', to: '/admin/estadisticas', label: 'Estadísticas', icon: 'chart', capacidad: 'estadisticas.ver' },
  { key: 'usuarios', to: '/admin/usuarios', label: 'Usuarios y roles', icon: 'users', capacidad: 'usuarios.gestionar' },
  { key: 'auditoria', to: '/admin/auditoria', label: 'Bitácora', icon: 'file', capacidad: 'auditoria.ver' },
  { key: 'config', to: '/admin/configuracion', label: 'Configuración', icon: 'settings', capacidad: 'configuracion.gestionar' },
]

/** Iniciales para el avatar del panel: dos letras, sin foto que subir. */
export function inicialesDe(nombreCompleto = '') {
  const partes = nombreCompleto.trim().split(/\s+/).filter(Boolean)
  if (!partes.length) return '··'
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase()
  return `${partes[0][0]}${partes[1][0]}`.toUpperCase()
}
