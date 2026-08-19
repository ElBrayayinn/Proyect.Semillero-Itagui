/**
 * Cuentas del panel.
 *
 * Tres decisiones que este service defiende:
 *
 *  · **Nadie crea contrasenas ajenas.** La cuenta nace sin contrasena y con una
 *    invitacion de siete dias; la contrasena la define su dueno al aceptarla.
 *  · **Siempre queda un administrador.** No se puede desactivar ni degradar al
 *    ultimo ADMIN activo: dejaria el panel sin nadie que pueda gestionarlo.
 *  · **Desactivar cierra la sesion.** Quitarle el acceso a alguien que sigue con
 *    su token vivo no es quitarle el acceso.
 */

import { ErrorNoEncontrado, ErrorConflicto, ErrorReglaDeNegocio } from '../../shared/errors/index.js'
import { paginacionDe, listado } from '../../shared/utils/respuestas.js'
import { exigir, capacidadesDe } from '../../shared/lib/permisos.js'
import { registrarDesde } from '../../shared/lib/auditoria.js'
import { tokenAleatorio } from '../../shared/lib/jwt.js'
import { enviarPlantilla } from '../../shared/lib/correo.js'
import { invitacionUsuario } from '../../shared/lib/plantillas-correo.js'
import logger from '../../shared/lib/logger.js'
import * as repositorio from './usuarios.repository.js'

/** Días que dura una invitación sin usar. */
export const DIAS_INVITACION = 7

const NOMBRE_ROL = {
  ADMIN: 'Administrador',
  EDITOR: 'Editor',
  VERIFICADOR: 'Verificador',
  CONSULTA: 'Consulta',
}

function aFila(usuario) {
  const invitacionPendiente = Boolean(usuario.invitacionExpira)

  return {
    id: usuario.id,
    nombreCompleto: usuario.nombreCompleto,
    correo: usuario.correo,
    rol: usuario.rol,
    rolTexto: NOMBRE_ROL[usuario.rol] ?? usuario.rol,
    dependencia: usuario.dependencia,
    activo: usuario.activo,
    ultimoAcceso: usuario.ultimoAcceso,
    /// Distingue «invitado y sin entrar» de «activo que no entra hace meses».
    estado: invitacionPendiente
      ? 'INVITADO'
      : usuario.activo
        ? usuario.ultimoAcceso
          ? 'ACTIVO'
          : 'SIN_ESTRENAR'
        : 'DESACTIVADO',
    invitacionExpira: usuario.invitacionExpira,
    creadoPor: usuario.creadoPor,
    creadoEl: usuario.fechaCreacion,
  }
}

export async function listar(usuario, consulta) {
  exigir(usuario, 'usuarios.gestionar')
  const paginacion = paginacionDe(consulta)

  const { filas, total } = await repositorio.listar(
    { rol: consulta.rol, activo: consulta.activo, texto: consulta.q },
    paginacion,
  )

  const respuesta = listado(filas.map(aFila), paginacion, total)
  const roles = await repositorio.contarPorRol()
  respuesta.conteos = Object.fromEntries(roles.map((r) => [r.rol, r._count.rol]))
  return respuesta
}

async function exigirUsuario(id) {
  const encontrado = await repositorio.porId(id)
  if (!encontrado) throw new ErrorNoEncontrado('No encontramos esa cuenta')
  return encontrado
}

export async function detalle(usuario, id) {
  exigir(usuario, 'usuarios.gestionar')
  const cuenta = await exigirUsuario(id)

  return {
    ...aFila(cuenta),
    capacidades: capacidadesDe(cuenta.rol),
    carga: await repositorio.cargaAbierta(id),
  }
}

/** Datos de la invitación: token nuevo y su vencimiento. */
const nuevaInvitacion = () => ({
  invitacionToken: tokenAleatorio(),
  invitacionExpira: new Date(Date.now() + DIAS_INVITACION * 24 * 60 * 60 * 1000),
})

/**
 * Envia la invitacion. Si el correo falla, la cuenta ya existe y el token
 * sigue siendo valido: se avisa para que el admin reenvie, en vez de deshacer
 * el alta.
 */
async function enviarInvitacion(cuenta, token, invitadoPor) {
  try {
    await enviarPlantilla(
      cuenta.correo,
      invitacionUsuario({
        nombre: cuenta.nombreCompleto.split(' ')[0],
        token,
        rol: NOMBRE_ROL[cuenta.rol] ?? cuenta.rol,
        invitadoPor,
      }),
    )
    return null
  } catch (error) {
    logger.error(`No se pudo enviar la invitación a ${cuenta.correo}`, { error: error.message })
    return 'La cuenta quedó creada, pero el correo de invitación no salió. Reenvíalo desde la ficha de la cuenta.'
  }
}

/** Crea la cuenta e invita. La contraseña la define quien la recibe. */
export async function crear(usuario, datos, req) {
  exigir(usuario, 'usuarios.gestionar')

  const existente = await repositorio.porCorreo(datos.correo)
  if (existente) {
    throw new ErrorConflicto(
      `Ya hay una cuenta con el correo ${datos.correo}`,
      { correo: 'Ya registrado' },
      'CORREO_REGISTRADO',
    )
  }

  const invitacion = nuevaInvitacion()
  const cuenta = await repositorio.crear({
    ...datos,
    ...invitacion,
    /// Sin contraseña hasta que acepte: no hay clave temporal que circule.
    hashContrasena: null,
    activo: false,
    creadoPorId: usuario.id,
  })

  const aviso = await enviarInvitacion(cuenta, invitacion.invitacionToken, usuario.nombreCompleto)

  await registrarDesde(req, {
    accion: 'crear',
    entidad: 'usuario',
    entidadId: cuenta.id,
    cambios: { despues: { correo: cuenta.correo, rol: cuenta.rol } },
  })

  return {
    ...aFila(cuenta),
    mensaje: `Invitamos a ${cuenta.correo}. Tiene ${DIAS_INVITACION} días para activar la cuenta`,
    aviso,
  }
}

/** Reenvía la invitación con un token nuevo. */
export async function reinvitar(usuario, id, req) {
  exigir(usuario, 'usuarios.gestionar')
  const cuenta = await exigirUsuario(id)

  if (cuenta.ultimoAcceso) {
    throw new ErrorReglaDeNegocio(
      'Esa cuenta ya se activó. Si perdió la contraseña, debe usar «olvidé mi contraseña»',
      null,
      'CUENTA_ACTIVADA',
    )
  }

  const invitacion = nuevaInvitacion()
  const actualizada = await repositorio.actualizar(id, invitacion)
  const aviso = await enviarInvitacion(actualizada, invitacion.invitacionToken, usuario.nombreCompleto)

  await registrarDesde(req, {
    accion: 'reinvitar',
    entidad: 'usuario',
    entidadId: id,
    cambios: { despues: { correo: cuenta.correo } },
  })

  return {
    ...aFila(actualizada),
    mensaje: `Reenviamos la invitación a ${cuenta.correo}`,
    aviso,
  }
}

/** Comprueba que la operación no deja el panel sin administradores. */
async function exigirOtroAdmin(cuenta, accion) {
  if (cuenta.rol !== 'ADMIN' || !cuenta.activo) return
  const admins = await repositorio.contarAdmins()
  if (admins > 1) return

  throw new ErrorReglaDeNegocio(
    `Es el único administrador activo: nombra otro antes de ${accion}`,
    null,
    'ULTIMO_ADMIN',
  )
}

export async function actualizar(usuario, id, datos, req) {
  exigir(usuario, 'usuarios.gestionar')
  const cuenta = await exigirUsuario(id)

  if (datos.rol && datos.rol !== cuenta.rol) {
    await exigirOtroAdmin(cuenta, 'cambiarle el rol')
  }

  const actualizada = await repositorio.actualizar(id, datos)

  /// Cambiar el rol cambia lo que puede hacer: el token viejo lleva el rol
  /// anterior, así que las sesiones abiertas dejan de valer.
  if (datos.rol && datos.rol !== cuenta.rol) await repositorio.revocarSesionesDe(id)

  await registrarDesde(req, {
    accion: 'actualizar',
    entidad: 'usuario',
    entidadId: id,
    cambios: {
      antes: { correo: cuenta.correo, rol: cuenta.rol, dependencia: cuenta.dependencia },
      despues: { rol: actualizada.rol, dependencia: actualizada.dependencia },
    },
  })

  return {
    ...aFila(actualizada),
    mensaje:
      datos.rol && datos.rol !== cuenta.rol
        ? `${actualizada.nombreCompleto} ahora es ${NOMBRE_ROL[actualizada.rol]}. Se cerraron sus sesiones abiertas`
        : 'Cuenta actualizada',
  }
}

/** Activa o desactiva la cuenta. */
export async function cambiarActivo(usuario, id, { activo }, req) {
  exigir(usuario, 'usuarios.gestionar')
  const cuenta = await exigirUsuario(id)

  if (cuenta.id === usuario.id && !activo) {
    throw new ErrorReglaDeNegocio('No puedes desactivar tu propia cuenta', null, 'CUENTA_PROPIA')
  }
  if (activo === cuenta.activo) {
    return { ...aFila(cuenta), mensaje: activo ? 'La cuenta ya estaba activa' : 'La cuenta ya estaba desactivada' }
  }

  let carga = { total: 0 }
  if (!activo) {
    await exigirOtroAdmin(cuenta, 'desactivarla')
    carga = await repositorio.cargaAbierta(id)
  }

  const actualizada = await repositorio.actualizar(id, { activo })
  if (!activo) await repositorio.revocarSesionesDe(id)

  await registrarDesde(req, {
    accion: activo ? 'activar' : 'desactivar',
    entidad: 'usuario',
    entidadId: id,
    /// El correo va en el diff para que la línea de auditoría diga a quién.
    cambios: { antes: { correo: cuenta.correo, activo: cuenta.activo }, despues: { activo } },
  })

  return {
    ...aFila(actualizada),
    mensaje: activo
      ? `${actualizada.nombreCompleto} vuelve a tener acceso al panel`
      : `${actualizada.nombreCompleto} ya no puede entrar al panel`,
    /// Reasignar el trabajo abierto es responsabilidad de quien desactiva.
    aviso: carga.total
      ? `Tenía ${carga.solicitudes} solicitud(es) y ${carga.pqrs} PQRS asignadas. Reasígnalas para que no venzan.`
      : null,
  }
}
