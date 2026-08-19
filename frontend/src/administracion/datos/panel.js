/**
 * Llamadas del panel administrativo.
 *
 * Todo lo de aquí cuelga de `/api/admin` y exige sesión: el token lo pone el
 * cliente HTTP a partir de lo que guarda `SesionContexto`, así que las vistas
 * no tienen que acordarse de nada.
 *
 * Los estados son los del esquema. Su texto en español está aquí y no en la
 * base porque son vocabulario del panel, no contenido editable: un funcionario
 * no debería poder renombrar «Publicado» y dejar el flujo de trabajo sin
 * sentido.
 */

import api from '@/compartido/datos/api.js'

// ── Resumen del panel ──────────────────────────────────────────────────────

export const resumenPanel = (senal) => api.obtener('/admin/resumen', undefined, senal)

/**
 * El servidor devuelve sus enlaces bajo `/panel`, que es como se llama el
 * módulo en el backend; en el navegador la sección vive en `/admin`. Se
 * traduce en un solo sitio en vez de repetir el prefijo en cada vista.
 */
export const rutaDePanel = (ruta) =>
  typeof ruta === 'string' && ruta.startsWith('/panel') ? ruta.replace('/panel', '/admin') : ruta

// ── Sitios ─────────────────────────────────────────────────────────────────

export const ESTADOS_SITIO = [
  { valor: 'PUBLICADO', texto: 'Publicado', tono: 'verde' },
  { valor: 'BORRADOR', texto: 'Borrador', tono: 'gris' },
  { valor: 'EN_REVISION', texto: 'En revisión', tono: 'amarillo' },
  { valor: 'ARCHIVADO', texto: 'Archivado', tono: 'gris' },
]

export const estadoDeSitio = (valor) =>
  ESTADOS_SITIO.find((e) => e.valor === valor) ?? { valor, texto: valor, tono: 'gris' }

export const listarSitiosAdmin = (filtros, senal) =>
  api.obtener('/admin/sitios', filtros, senal)

export const detalleSitioAdmin = (id, senal) =>
  api.obtener(`/admin/sitios/${id}`, undefined, senal)

export const crearSitio = (datos) => api.crear('/admin/sitios', datos)

export const actualizarSitio = (id, cambios) => api.modificar(`/admin/sitios/${id}`, cambios)

export const cambiarEstadoSitio = (id, estado) =>
  api.modificar(`/admin/sitios/${id}/estado`, { estado })

/** La exportación no pasa por `fetch`: se abre y el navegador la descarga. */
export const urlExportarSitios = (filtros) => api.url('/admin/exportar/sitios', filtros)

// ── Solicitudes de registro ────────────────────────────────────────────────
// Los textos de estado los escribe el servidor (`estadoTexto`) porque el mismo
// vocabulario viaja al correo del solicitante y a la consulta pública por
// radicado: si el panel se inventara los suyos, dirían cosas distintas de lo
// que la persona ya leyó. Aquí sólo queda el color, que es cosa de la vista.

export const ESTADOS_SOLICITUD = [
  { valor: 'NUEVA', texto: 'Nuevas', tono: 'amarillo' },
  { valor: 'EN_VERIFICACION', texto: 'En verificación', tono: 'azul' },
  { valor: 'CORRECCION_SOLICITADA', texto: 'Con corrección pedida', tono: 'amarillo' },
  { valor: 'APROBADA', texto: 'Aprobadas', tono: 'verde' },
  { valor: 'RECHAZADA', texto: 'Rechazadas', tono: 'rojo' },
]

export const tonoDeSolicitud = (valor) =>
  ESTADOS_SOLICITUD.find((e) => e.valor === valor)?.tono ?? 'gris'

export const listarSolicitudes = (filtros, senal) =>
  api.obtener('/admin/solicitudes', filtros, senal)

export const detalleSolicitud = (id, senal) =>
  api.obtener(`/admin/solicitudes/${id}`, undefined, senal)

export const asignarSolicitud = (id, usuarioId) =>
  api.modificar(`/admin/solicitudes/${id}/asignar`, { usuarioId })

export const guardarVerificacion = (id, listaVerificacion, notaVerificacion) =>
  api.modificar(`/admin/solicitudes/${id}/verificacion`, { listaVerificacion, notaVerificacion })

export const agendarVisita = (id, fecha, nota) =>
  api.crear(`/admin/solicitudes/${id}/visita`, { fecha, nota })

export const aprobarSolicitud = (id) => api.crear(`/admin/solicitudes/${id}/aprobar`, {})

export const rechazarSolicitud = (id, motivo) =>
  api.crear(`/admin/solicitudes/${id}/rechazar`, { motivo })

export const pedirCorreccion = (id, observacion) =>
  api.crear(`/admin/solicitudes/${id}/corregir`, { observacion })

// ── Eventos ────────────────────────────────────────────────────────────────

export const ESTADOS_EVENTO = [
  { valor: 'PUBLICADO', texto: 'Publicado', tono: 'verde' },
  { valor: 'PROGRAMADO', texto: 'Programado', tono: 'azul' },
  { valor: 'BORRADOR', texto: 'Borrador', tono: 'gris' },
  { valor: 'CANCELADO', texto: 'Cancelado', tono: 'amarillo' },
]

export const estadoDeEvento = (valor) =>
  ESTADOS_EVENTO.find((e) => e.valor === valor) ?? { valor, texto: valor, tono: 'gris' }

export const listarEventosAdmin = (filtros, senal) =>
  api.obtener('/admin/eventos', filtros, senal)

export const detalleEventoAdmin = (id, senal) =>
  api.obtener(`/admin/eventos/${id}`, undefined, senal)

export const crearEvento = (datos) => api.crear('/admin/eventos', datos)

export const actualizarEvento = (id, cambios) => api.modificar(`/admin/eventos/${id}`, cambios)

export const cambiarEstadoEvento = (id, estado) =>
  api.modificar(`/admin/eventos/${id}/estado`, { estado })

// ── Recorridos ─────────────────────────────────────────────────────────────

export const ESTADOS_RECORRIDO = ESTADOS_SITIO

export const listarRecorridosAdmin = (filtros, senal) =>
  api.obtener('/admin/recorridos', filtros, senal)

export const cambiarEstadoRecorrido = (id, estado) =>
  api.modificar(`/admin/recorridos/${id}/estado`, { estado })

// ── PQRS ───────────────────────────────────────────────────────────────────
// El término de respuesta es de ley y lo calcula el servidor en días hábiles;
// aquí no se replica ningún plazo.

export const ESTADOS_PQRS = [
  { valor: 'RECIBIDA', texto: 'Recibidas', tono: 'amarillo' },
  { valor: 'ASIGNADA', texto: 'Asignadas', tono: 'azul' },
  { valor: 'RESPONDIDA', texto: 'Respondidas', tono: 'verde' },
  { valor: 'TRASLADADA', texto: 'Trasladadas', tono: 'gris' },
  { valor: 'CERRADA', texto: 'Cerradas', tono: 'verde' },
]

export const tonoDePqrs = (valor) => ESTADOS_PQRS.find((e) => e.valor === valor)?.tono ?? 'gris'

export const listarPqrs = (filtros, senal) => api.obtener('/admin/pqrs', filtros, senal)

export const detallePqrs = (id, senal) => api.obtener(`/admin/pqrs/${id}`, undefined, senal)

export const plantillasPqrs = (tipo, senal) =>
  api.obtener('/admin/pqrs/plantillas', { tipo }, senal)

export const responderPqrs = (id, respuesta, cerrar = true) =>
  api.crear(`/admin/pqrs/${id}/responder`, { respuesta, cerrar })

export const trasladarPqrs = (id, dependencia, nota) =>
  api.crear(`/admin/pqrs/${id}/trasladar`, { dependencia, nota })

export const asignarPqrs = (id, usuarioId) =>
  api.modificar(`/admin/pqrs/${id}/asignar`, { usuarioId })

/**
 * Indicadores del mes: radicadas, respondidas, vencidas, cumplimiento del
 * término y promedio de días hábiles. Son las cifras que la Secretaría reporta,
 * así que se leen del servidor y no se calculan en el navegador.
 */
export const informeMensualPqrs = (senal) =>
  api.obtener('/admin/pqrs/informe-mensual', undefined, senal)

// ── Contenido editorial ────────────────────────────────────────────────────

export const leerContenido = (pagina, senal) =>
  api.obtener(`/admin/contenido/${pagina}`, undefined, senal)

export const guardarBloque = (pagina, bloque, datos, orden) =>
  api.reemplazar(`/admin/contenido/${pagina}/${bloque}`, { datos, orden })

export const eliminarBloque = (pagina, bloque) =>
  api.borrar(`/admin/contenido/${pagina}/${bloque}`)

export const reordenarBloques = (pagina, bloques) =>
  api.modificar(`/admin/contenido/${pagina}/orden`, { bloques })

// ── Banco de archivos ──────────────────────────────────────────────────────
// La subida va como `FormData` porque lleva los binarios; el resto de campos
// viajan en el mismo multipart y el servidor los coacciona.

export const TIPOS_MEDIA = [
  { valor: 'FOTOGRAFIA', texto: 'Fotografías' },
  { valor: 'DOCUMENTO', texto: 'Documentos' },
  { valor: 'VIDEO', texto: 'Vídeo' },
]

export const listarMedia = (filtros, senal) => api.obtener('/admin/media', filtros, senal)

export const almacenamiento = (senal) =>
  api.obtener('/admin/media/almacenamiento', undefined, senal)

export const coleccionesMedia = (senal) =>
  api.obtener('/admin/media/colecciones', undefined, senal).then((r) => r.datos)

export function subirArchivos(archivos, campos = {}) {
  const formulario = new FormData()
  for (const archivo of archivos) formulario.append('archivos', archivo)
  for (const [clave, valor] of Object.entries(campos)) {
    if (valor === undefined || valor === null || valor === '') continue
    formulario.append(clave, String(valor))
  }
  return api.enviar('/admin/media', formulario)
}

export const actualizarMedia = (id, cambios) => api.modificar(`/admin/media/${id}`, cambios)

export const eliminarMedia = (id) => api.borrar(`/admin/media/${id}`)

export const usosDeMedia = (id, senal) => api.obtener(`/admin/media/${id}/usos`, undefined, senal)

// ── Categorías ─────────────────────────────────────────────────────────────

export const listarCategoriasAdmin = (senal) =>
  api.obtener('/admin/categorias', undefined, senal).then((r) => r.datos ?? r)

// ── Moderación: reseñas y aportes de la galería ────────────────────────────
// Ni una reseña ni una fotografía ciudadana salen al portal sin que alguien
// las mire: son contenido de terceros publicado bajo el nombre del municipio.

/**
 * Los dos enumerados no coinciden: una reseña queda APROBADA y un aporte
 * APROBADO. Es el esquema de la base y no se traduce en el cliente, así que
 * cada bandeja usa el suyo.
 */
export const ESTADOS_RESENA = [
  { valor: 'PENDIENTE', texto: 'Pendientes', tono: 'amarillo' },
  { valor: 'APROBADA', texto: 'Aprobadas', tono: 'verde' },
  { valor: 'RECHAZADA', texto: 'Rechazadas', tono: 'rojo' },
]

export const ESTADOS_APORTE = [
  { valor: 'PENDIENTE', texto: 'Pendientes', tono: 'amarillo' },
  { valor: 'APROBADO', texto: 'Aprobados', tono: 'verde' },
  { valor: 'RECHAZADO', texto: 'Rechazados', tono: 'rojo' },
]

export const marcaDeModeracion = (estados, valor) =>
  estados.find((e) => e.valor === valor) ?? { valor, texto: valor, tono: 'gris' }

export const listarResenas = (filtros, senal) => api.obtener('/admin/resenas', filtros, senal)

export const moderarResena = (id, estado, motivo) =>
  api.modificar(`/admin/resenas/${id}/moderar`, { estado, motivo })

export const listarAportes = (filtros, senal) => api.obtener('/admin/aportes', filtros, senal)

export const aprobarAporte = (id, datos) => api.crear(`/admin/aportes/${id}/aprobar`, datos)

export const rechazarAporte = (id, motivo) =>
  api.crear(`/admin/aportes/${id}/rechazar`, { motivo })

/**
 * Categorías que la galería ya usa, con cuántas fotos tiene cada una. Se leen
 * del endpoint público porque son exactamente las pestañas que el visitante
 * ve: al aprobar un aporte hay que meterlo en una de ellas, no inventar otra.
 */
export const listarFotosCategorias = (senal) =>
  api.obtener('/galeria', { limite: 1 }, senal).then((r) => r.filtros?.categorias ?? [])

// ── Bitácora de auditoría ──────────────────────────────────────────────────
// El servidor redacta cada línea («Fulana publicó la ficha X») y devuelve los
// filtros con lo que de verdad hay registrado. No se arma el texto aquí: quien
// conoce el vocabulario de cada acción es el módulo que la registró.

export const listarAuditoria = (filtros, senal) =>
  api.obtener('/admin/auditoria', filtros, senal)

// ── Usuarios del panel ─────────────────────────────────────────────────────
// Nadie elige la contraseña de otra persona: el alta manda una invitación y
// quien la recibe pone la suya.

export const ROLES = [
  {
    valor: 'ADMIN',
    texto: 'Administrador',
    descripcion: 'Acceso completo, incluidos usuarios y configuración.',
  },
  { valor: 'EDITOR', texto: 'Editor', descripcion: 'Crea y edita contenido; publicar va aparte.' },
  {
    valor: 'VERIFICADOR',
    texto: 'Verificador',
    descripcion: 'Atiende solicitudes de registro y PQRS.',
  },
  { valor: 'CONSULTA', texto: 'Consulta', descripcion: 'Sólo lectura de bandejas e informes.' },
]

export const listarUsuarios = (filtros, senal) => api.obtener('/admin/usuarios', filtros, senal)

export const invitarUsuario = (datos) => api.crear('/admin/usuarios', datos)

export const actualizarUsuario = (id, cambios) => api.modificar(`/admin/usuarios/${id}`, cambios)

export const cambiarActivoUsuario = (id, activo) =>
  api.modificar(`/admin/usuarios/${id}/activo`, { activo })

export const reinvitarUsuario = (id) => api.crear(`/admin/usuarios/${id}/reinvitar`, {})

// ── Estadísticas ───────────────────────────────────────────────────────────

export const PERIODOS = [
  { valor: '7d', texto: '7 días' },
  { valor: '30d', texto: '30 días' },
  { valor: '60d', texto: '60 días' },
  { valor: '12m', texto: '12 meses' },
]

export const estadisticas = (periodo, senal) =>
  api.obtener('/admin/estadisticas', { periodo }, senal)

// ── Configuración del portal ───────────────────────────────────────────────

export const leerConfiguracionAdmin = (senal) =>
  api.obtener('/admin/configuracion', undefined, senal)

export const guardarConfiguracion = (cambios) => api.modificar('/admin/configuracion', cambios)
