import test from 'node:test'
import assert from 'node:assert/strict'

import { puede, exigir, MATRIZ, CAPACIDADES } from '../src/shared/lib/permisos.js'
import { ErrorSinPermiso } from '../src/shared/errors/index.js'

const ROLES = ['ADMIN', 'EDITOR', 'VERIFICADOR', 'CONSULTA']

/**
 * La matriz normativa del diseño, fila por fila. Si alguien cambia el mapa de
 * capacidades sin querer, esta prueba lo dice antes que la Secretaría.
 */
const MATRIZ_DEL_DISENO = [
  { accion: 'sitios.escribir', permite: ['ADMIN', 'EDITOR', 'VERIFICADOR'] },
  { accion: 'sitios.publicar', permite: ['ADMIN'] },
  { accion: 'solicitudes.aprobar', permite: ['ADMIN', 'VERIFICADOR'] },
  { accion: 'pqrs.responder', permite: ['ADMIN', 'EDITOR'] },
  { accion: 'usuarios.gestionar', permite: ['ADMIN'] },
  { accion: 'configuracion.gestionar', permite: ['ADMIN'] },
]

for (const { accion, permite } of MATRIZ_DEL_DISENO) {
  test(`«${CAPACIDADES[accion]}» solo la pueden ${permite.join(', ')}`, () => {
    for (const rol of ROLES) {
      assert.equal(
        puede(rol, accion),
        permite.includes(rol),
        `${rol} y ${accion} no coinciden con la matriz del diseño`,
      )
    }
  })
}

test('el rol Consulta no tiene ninguna capacidad de escritura', () => {
  const escrituras = MATRIZ.CONSULTA.filter((c) =>
    /\.(escribir|publicar|aprobar|responder|moderar|gestionar|verificar|eliminar|traducir)$/.test(c),
  )
  assert.deepEqual(escrituras, [])
})

test('sin rol o con un rol desconocido no se puede nada', () => {
  assert.equal(puede(null, 'panel.ver'), false)
  assert.equal(puede(undefined, 'panel.ver'), false)
  assert.equal(puede('PASANTE', 'panel.ver'), false)
})

test('una capacidad que no existe se niega, no se concede por descuido', () => {
  assert.equal(puede('ADMIN', 'sitios.incendiar'), false)
})

test('exigir explica en español qué le falta al rol', () => {
  assert.throws(
    () => exigir({ id: 3, rol: 'EDITOR' }, 'sitios.publicar'),
    (error) => {
      assert.ok(error instanceof ErrorSinPermiso)
      assert.equal(error.estado, 403)
      assert.equal(error.message, 'Tu rol no permite publicar, despublicar o archivar sitios')
      return true
    },
  )
  /// El admin pasa sin ruido.
  assert.doesNotThrow(() => exigir({ id: 1, rol: 'ADMIN' }, 'sitios.publicar'))
})

test('cada capacidad de la matriz está declarada con su texto', () => {
  for (const [rol, capacidades] of Object.entries(MATRIZ)) {
    for (const capacidad of capacidades) {
      assert.ok(CAPACIDADES[capacidad], `${rol} declara «${capacidad}», que no existe`)
    }
  }
})
