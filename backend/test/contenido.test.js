import test from 'node:test'
import assert from 'node:assert/strict'

import {
  esquemaGuardar,
  esquemaBloque,
  esquemaPagina,
  esquemaReordenar,
  PAGINAS,
} from '../src/modules/conoce/conoce.admin.validators.js'
import { esquemaSuscribir, esquemaToken } from '../src/modules/boletin/boletin.validators.js'
import { puede, CAPACIDADES } from '../src/shared/lib/permisos.js'

// ── Editor de contenido editorial ──────────────────────────────────────────

test('solo se pueden editar las páginas declaradas', () => {
  for (const pagina of PAGINAS) {
    assert.doesNotThrow(() => esquemaPagina.parse({ pagina }))
  }
  assert.throws(() => esquemaPagina.parse({ pagina: 'inventada' }))
})

test('el nombre del bloque va en kebab y sin mayúsculas', () => {
  assert.doesNotThrow(() => esquemaBloque.parse({ pagina: 'conoce', bloque: 'datos-utiles' }))
  assert.throws(() => esquemaBloque.parse({ pagina: 'conoce', bloque: 'Datos Útiles' }))
  assert.throws(() => esquemaBloque.parse({ pagina: 'conoce', bloque: 'datos_utiles' }))
})

test('un bloque acepta objeto y lista, pero no un valor suelto', () => {
  assert.doesNotThrow(() => esquemaGuardar.parse({ datos: { titulo: 'Hola' } }))
  assert.doesNotThrow(() => esquemaGuardar.parse({ datos: [{ texto: 'uno' }] }))
  assert.throws(() => esquemaGuardar.parse({ datos: 'una cadena' }))
  assert.throws(() => esquemaGuardar.parse({ datos: 42 }))
})

test('reordenar exige al menos un bloque con su posición', () => {
  assert.doesNotThrow(() =>
    esquemaReordenar.parse({ bloques: [{ bloque: 'hitos', orden: 0 }] }),
  )
  assert.throws(() => esquemaReordenar.parse({ bloques: [] }))
})

test('editar contenido es capacidad del Editor, no de Consulta', () => {
  assert.ok(CAPACIDADES['contenido.escribir'], 'la capacidad debe estar declarada')
  assert.equal(puede('ADMIN', 'contenido.escribir'), true)
  assert.equal(puede('EDITOR', 'contenido.escribir'), true)
  assert.equal(puede('CONSULTA', 'contenido.escribir'), false)
  assert.equal(puede('VERIFICADOR', 'contenido.escribir'), false)
})

// ── Boletín ────────────────────────────────────────────────────────────────

test('el correo del boletín se normaliza a minúsculas', () => {
  const { correo } = esquemaSuscribir.parse({ correo: '  Vecina@Itagui.GOV.co ' })
  assert.equal(correo, 'vecina@itagui.gov.co')
})

test('un correo mal escrito se rechaza con un mensaje legible', () => {
  try {
    esquemaSuscribir.parse({ correo: 'no-es-un-correo' })
    assert.fail('debió rechazarlo')
  } catch (error) {
    assert.match(error.issues[0].message, /correo/i)
  }
})

test('el campo trampa es opcional y no rompe el alta', () => {
  assert.doesNotThrow(() => esquemaSuscribir.parse({ correo: 'a@b.co' }))
  const con = esquemaSuscribir.parse({ correo: 'a@b.co', sitioWeb: 'http://spam' })
  assert.equal(con.sitioWeb, 'http://spam')
})

test('el token de baja tiene la longitud de un aleatorio de 32 bytes', () => {
  assert.doesNotThrow(() => esquemaToken.parse({ token: 'a'.repeat(64) }))
  /// Un token corto sería adivinable: se rechaza antes de tocar la base.
  assert.throws(() => esquemaToken.parse({ token: 'abc' }))
})
