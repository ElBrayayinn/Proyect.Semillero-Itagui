/**
 * Matriz de permisos del panel.
 *
 * El diseno la define como normativa, asi que vive en un solo mapa de
 * capacidades y no en comparaciones de rol repartidas por el codigo. Quien
 * necesite decidir pregunta `puede(rol, capacidad)`; nadie compara
 * `rol === 'ADMIN'` por su cuenta.
 *
 * La matriz del diseno:
 *
 *   Accion                              Admin  Editor  Verificador  Consulta
 *   Crear y editar sitios                 si     si        si          no
 *   Publicar y despublicar                si     no        no          no
 *   Aprobar solicitudes                   si     no        si          no
 *   Responder PQRS                        si     si        no          no
 *   Gestionar usuarios y configuracion    si     no        no          no
 *
 * Lo que la matriz no nombra se deduce del oficio de cada rol: el Verificador
 * sale a campo y toca fichas de sitio, pero no la agenda ni la galeria; el
 * Editor lleva el contenido publicado; Consulta solo mira.
 */

import { ErrorSinPermiso } from '../errors/index.js'

/** Capacidades del sistema, con el texto que se muestra al negar el acceso. */
export const CAPACIDADES = {
  'panel.ver': 'entrar al panel',
  'sitios.escribir': 'crear y editar sitios',
  'sitios.publicar': 'publicar, despublicar o archivar sitios',
  'sitios.traducir': 'gestionar traducciones',
  'eventos.escribir': 'crear y editar eventos',
  'eventos.publicar': 'publicar o cancelar eventos',
  'recorridos.escribir': 'crear y editar recorridos',
  'recorridos.publicar': 'publicar o archivar recorridos',
  'categorias.escribir': 'administrar categorías',
  'contenido.escribir': 'editar los textos y bloques del portal',
  'media.escribir': 'subir y organizar multimedia',
  'media.eliminar': 'eliminar archivos multimedia',
  'resenas.moderar': 'moderar reseñas y aportes',
  'solicitudes.ver': 'consultar solicitudes de registro',
  'solicitudes.verificar': 'verificar solicitudes en campo',
  'solicitudes.aprobar': 'aprobar o rechazar solicitudes',
  'pqrs.ver': 'consultar PQRS',
  'pqrs.responder': 'responder y trasladar PQRS',
  'usuarios.gestionar': 'gestionar usuarios',
  'configuracion.gestionar': 'cambiar la configuración del portal',
  'auditoria.ver': 'consultar la auditoría',
  'informes.generar': 'generar informes y exportaciones',
  'estadisticas.ver': 'consultar estadísticas',
}

/** @type {Record<string, string[]>} Capacidades por rol. */
export const MATRIZ = {
  ADMIN: Object.keys(CAPACIDADES),

  EDITOR: [
    'panel.ver',
    'sitios.escribir',
    'sitios.traducir',
    'eventos.escribir',
    'eventos.publicar',
    'recorridos.escribir',
    'categorias.escribir',
    /// Llevar el contenido publicado es justo el oficio del Editor.
    'contenido.escribir',
    'media.escribir',
    'resenas.moderar',
    'solicitudes.ver',
    'pqrs.ver',
    'pqrs.responder',
    'informes.generar',
    'estadisticas.ver',
  ],

  VERIFICADOR: [
    'panel.ver',
    'sitios.escribir',
    'media.escribir',
    'solicitudes.ver',
    'solicitudes.verificar',
    'solicitudes.aprobar',
    'pqrs.ver',
    'estadisticas.ver',
  ],

  /// Consulta solo lee: ninguna capacidad de escritura.
  CONSULTA: ['panel.ver', 'solicitudes.ver', 'pqrs.ver', 'estadisticas.ver'],
}

/**
 * @param {string|null|undefined} rol
 * @param {keyof CAPACIDADES} capacidad
 * @returns {boolean}
 */
export function puede(rol, capacidad) {
  if (!rol) return false
  return (MATRIZ[rol] ?? []).includes(capacidad)
}

/**
 * Exige una capacidad dentro de un service. Es la verificacion que manda: el
 * middleware de ruta es una primera barrera, pero el frontend nunca es la
 * fuente de verdad y hay acciones que solo el service sabe clasificar.
 *
 * @param {{rol:string, id:number}|null} usuario
 * @param {keyof CAPACIDADES} capacidad
 */
export function exigir(usuario, capacidad) {
  if (puede(usuario?.rol, capacidad)) return
  const accion = CAPACIDADES[capacidad] ?? 'realizar esta acción'
  throw new ErrorSinPermiso(`Tu rol no permite ${accion}`, { capacidad })
}

/** Capacidades de un rol, tal como las consume el frontend para pintar el menú. */
export const capacidadesDe = (rol) => [...(MATRIZ[rol] ?? [])]
