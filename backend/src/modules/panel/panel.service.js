/**
 * Resumen del panel.
 *
 * Es la primera pantalla después de entrar, y su trabajo es responder «¿qué
 * tengo que hacer hoy?». Por eso no muestra el mismo tablero a todo el mundo:
 * cada tarjeta y cada tarea se filtran por las capacidades de quien mira, así
 * que un Verificador ve visitas y solicitudes, y un Editor ve la agenda y la
 * moderación. Enseñar cifras sobre las que no se puede actuar es ruido.
 */

import { exigir, puede } from '../../shared/lib/permisos.js'
import { estadoVencimiento } from '../../shared/utils/dias-habiles.js'
import { formatoLargo, formatoHora, partesLocales } from '../../shared/utils/fechas.js'
import { recientes } from '../auditoria/auditoria.service.js'
import * as repositorio from './panel.repository.js'

/**
 * Saludo según la hora local.
 *
 * La hora sale de `partesLocales` y no del texto formateado: «1:11 p. m.» son
 * las trece horas en Bogotá, y leer el número de la izquierda daría la una de
 * la madrugada.
 */
function saludo(nombre) {
  const { hora } = partesLocales(new Date())
  const franja = hora < 12 ? 'Buenos días' : hora < 19 ? 'Buenas tardes' : 'Buenas noches'
  return `${franja}, ${nombre.split(' ')[0]}`
}

/** Tarjeta del tablero, con su enlace y su tono. */
const tarjeta = (clave, titulo, valor, { detalle = null, ruta = null, tono = 'neutro' } = {}) => ({
  clave,
  titulo,
  valor,
  detalle,
  ruta,
  tono,
})

function tarjetasDe(usuario, cifras) {
  const tarjetas = []

  if (puede(usuario.rol, 'sitios.escribir')) {
    tarjetas.push(
      tarjeta('sitios', 'Fichas publicadas', cifras.sitiosPublicados, {
        detalle: cifras.sitiosBorrador ? `${cifras.sitiosBorrador} en borrador` : 'Sin borradores',
        ruta: '/panel/sitios',
      }),
    )
  }

  if (puede(usuario.rol, 'eventos.escribir')) {
    tarjetas.push(
      tarjeta('eventos', 'Eventos próximos', cifras.eventosProximos, {
        detalle: 'En la agenda del portal',
        ruta: '/panel/eventos',
      }),
    )
  }

  if (puede(usuario.rol, 'solicitudes.ver')) {
    tarjetas.push(
      tarjeta('solicitudes', 'Solicitudes abiertas', cifras.solicitudesAbiertas, {
        detalle: textoPlazo(cifras.solicitudesVencidas, cifras.solicitudesPorVencer),
        ruta: '/panel/solicitudes',
        tono: cifras.solicitudesVencidas ? 'alerta' : cifras.solicitudesPorVencer ? 'aviso' : 'neutro',
      }),
    )
  }

  if (puede(usuario.rol, 'pqrs.ver')) {
    tarjetas.push(
      tarjeta('pqrs', 'PQRS sin responder', cifras.pqrsAbiertas, {
        detalle: textoPlazo(cifras.pqrsVencidas, cifras.pqrsPorVencer),
        ruta: '/panel/pqrs',
        tono: cifras.pqrsVencidas ? 'alerta' : cifras.pqrsPorVencer ? 'aviso' : 'neutro',
      }),
    )
  }

  if (puede(usuario.rol, 'resenas.moderar')) {
    tarjetas.push(
      tarjeta('moderacion', 'Pendientes de moderar', cifras.resenasPendientes + cifras.aportesPendientes, {
        detalle: `${cifras.resenasPendientes} reseña(s) y ${cifras.aportesPendientes} aporte(s)`,
        ruta: '/panel/moderacion',
        tono: cifras.resenasPendientes + cifras.aportesPendientes ? 'aviso' : 'neutro',
      }),
    )
  }

  return tarjetas
}

const textoPlazo = (vencidas, porVencer) => {
  if (vencidas) return `${vencidas} fuera de plazo`
  if (porVencer) return `${porVencer} vence(n) esta semana`
  return 'Todo dentro de plazo'
}

/** Tarea del día: qué es, para cuándo y adónde lleva. */
const tarea = (clave, texto, { ruta = null, urgencia = 'normal', detalle = null } = {}) => ({
  clave,
  texto,
  detalle,
  ruta,
  urgencia,
})

async function tareasDe(usuario, cifras) {
  const tareas = []

  if (puede(usuario.rol, 'pqrs.ver') || puede(usuario.rol, 'solicitudes.ver')) {
    const { solicitudes, pqrs } = await repositorio.porVencer()

    for (const solicitud of puede(usuario.rol, 'solicitudes.ver') ? solicitudes : []) {
      const plazo = estadoVencimiento(solicitud.fechaLimite)
      tareas.push(
        tarea('solicitud', `${solicitud.radicado} · ${solicitud.nombreSitio}`, {
          detalle: `${plazo.etiqueta}${solicitud.asignadoA ? ` · ${solicitud.asignadoA.nombreCompleto}` : ' · sin asignar'}`,
          ruta: `/panel/solicitudes/${solicitud.id}`,
          urgencia: plazo.vencido ? 'vencida' : plazo.venceHoy ? 'hoy' : 'normal',
        }),
      )
    }

    for (const registro of puede(usuario.rol, 'pqrs.ver') ? pqrs : []) {
      const plazo = estadoVencimiento(registro.fechaLimite)
      tareas.push(
        tarea('pqrs', `${registro.radicado} · ${registro.asunto}`, {
          detalle: `${plazo.etiqueta}${registro.asignadoA ? ` · ${registro.asignadoA.nombreCompleto}` : ' · sin asignar'}`,
          ruta: `/panel/pqrs/${registro.id}`,
          urgencia: plazo.vencido ? 'vencida' : plazo.venceHoy ? 'hoy' : 'normal',
        }),
      )
    }
  }

  if (puede(usuario.rol, 'solicitudes.verificar')) {
    for (const visita of await repositorio.visitasDeHoy()) {
      tareas.push(
        tarea('visita', `Visita a ${visita.nombreSitio}`, {
          detalle: `${formatoHora(visita.fechaVisitaAgendada)} · ${visita.direccion ?? 'sin dirección'}`,
          ruta: `/panel/solicitudes/${visita.id}`,
          urgencia: 'hoy',
        }),
      )
    }
  }

  if (puede(usuario.rol, 'resenas.moderar') && cifras.resenasPendientes) {
    tareas.push(
      tarea('resenas', `Hay ${cifras.resenasPendientes} reseña(s) esperando moderación`, {
        ruta: '/panel/moderacion/resenas',
      }),
    )
  }

  if (puede(usuario.rol, 'media.escribir') && cifras.mediaSinAlt) {
    tareas.push(
      tarea('accesibilidad', `${cifras.mediaSinAlt} fotografía(s) sin texto alternativo`, {
        detalle: 'Sin descripción no se pueden leer con lector de pantalla',
        ruta: '/panel/media?sinAlt=true',
      }),
    )
  }

  /// Primero lo vencido, después lo de hoy, y dentro de cada grupo el orden en
  /// que se armó, que ya viene por fecha límite.
  const peso = { vencida: 0, hoy: 1, normal: 2 }
  return tareas.sort((a, b) => peso[a.urgencia] - peso[b.urgencia])
}

/** Resumen completo. */
export async function resumen(usuario) {
  exigir(usuario, 'panel.ver')

  const cifras = await repositorio.tarjetas()
  const [tareas, actividad, programadas] = await Promise.all([
    tareasDe(usuario, cifras),
    puede(usuario.rol, 'auditoria.ver') ? recientes(8) : Promise.resolve([]),
    puede(usuario.rol, 'eventos.escribir') ? repositorio.publicacionesProgramadas() : Promise.resolve([]),
  ])

  return {
    saludo: saludo(usuario.nombreCompleto),
    fecha: formatoLargo(new Date()),
    tarjetas: tarjetasDe(usuario, cifras),
    tareas,
    /// Sin nada pendiente, el panel lo dice en vez de mostrar un hueco.
    sinTareas: tareas.length === 0 ? 'No tienes nada pendiente por ahora' : null,
    publicacionesProgramadas: programadas.map((evento) => ({
      id: evento.id,
      slug: evento.slug,
      titulo: evento.titulo,
      publicarEl: evento.publicarEl,
      texto: `«${evento.titulo}» se publica el ${formatoLargo(evento.publicarEl)}`,
    })),
    actividad,
    cifras,
  }
}

/** Reparto del trabajo abierto entre el equipo. */
export async function carga(usuario) {
  exigir(usuario, 'panel.ver')
  const { solicitudes, pqrs, usuarios } = await repositorio.cargaPorPersona()

  const cuenta = (grupos, id) =>
    grupos.find((g) => g.asignadoAId === id)?._count.asignadoAId ?? 0

  return {
    datos: usuarios
      .map((persona) => ({
        id: persona.id,
        nombreCompleto: persona.nombreCompleto,
        rol: persona.rol,
        solicitudes: cuenta(solicitudes, persona.id),
        pqrs: cuenta(pqrs, persona.id),
        total: cuenta(solicitudes, persona.id) + cuenta(pqrs, persona.id),
      }))
      .sort((a, b) => b.total - a.total),
    sinAsignar: {
      solicitudes: cuenta(solicitudes, null),
      pqrs: cuenta(pqrs, null),
    },
  }
}
