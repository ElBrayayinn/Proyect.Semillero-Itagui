import test from 'node:test'
import assert from 'node:assert/strict'

import { limpiarTermino, resaltar, puntuar, MINIMO_CARACTERES } from '../src/modules/busqueda/busqueda.service.js'
import { dispositivoDe } from '../src/modules/analitica/analitica.service.js'

test('los comodines de SQL no llegan a la consulta', () => {
  // Prisma no escapa % ni _ dentro de `contains`: sin esta limpieza, buscar
  // «%» devolvería el inventario entero como si todo coincidiera.
  assert.equal(limpiarTermino('%'), '')
  assert.equal(limpiarTermino('par%que'), 'par que')
  assert.equal(limpiarTermino('_ditaires_'), 'ditaires')
  assert.equal(limpiarTermino('a\\b'), 'a b')
})

test('el término se recorta y se normaliza el espacio', () => {
  assert.equal(limpiarTermino('  parque   ditaires  '), 'parque ditaires')
  assert.equal(limpiarTermino('x'.repeat(200)).length, 80)
  assert.equal(limpiarTermino(null), '')
  assert.equal(limpiarTermino(undefined), '')
})

test('el autocompletado arranca en el segundo carácter', () => {
  assert.equal(MINIMO_CARACTERES, 2)
})

test('el resaltado marca el fragmento coincidente y conserva el texto', () => {
  const partes = resaltar('Parque Ditaires', 'Di')

  assert.deepEqual(partes, [
    { texto: 'Parque ', coincide: false },
    { texto: 'Di', coincide: true },
    { texto: 'taires', coincide: false },
  ])
  assert.equal(partes.map((p) => p.texto).join(''), 'Parque Ditaires')
})

test('el resaltado encuentra el fragmento aunque el usuario no escriba tildes', () => {
  // Quien teclea «itagui» tiene que ver resaltado el «Itagüí» real.
  const partes = resaltar('Recorrido por Itagüí', 'itagui')

  assert.equal(partes.find((p) => p.coincide).texto, 'Itagüí')
  assert.equal(partes.map((p) => p.texto).join(''), 'Recorrido por Itagüí')
})

test('el resaltado al principio no deja un fragmento vacío delante', () => {
  assert.deepEqual(resaltar('Ditaires', 'Dita'), [
    { texto: 'Dita', coincide: true },
    { texto: 'ires', coincide: false },
  ])
})

test('sin coincidencia el texto viaja entero y sin marcar', () => {
  assert.deepEqual(resaltar('Casa de la Cultura', 'zzz'), [
    { texto: 'Casa de la Cultura', coincide: false },
  ])
})

test('el nombre pesa más que el texto secundario', () => {
  const enNombre = puntuar({ titulo: 'Parque Ditaires', secundario: '', termino: 'ditaires' })
  const enTexto = puntuar({
    titulo: 'Mercado de Santa María',
    secundario: 'A diez minutos del Parque Ditaires',
    termino: 'ditaires',
  })

  assert.ok(enNombre > enTexto, `${enNombre} debería superar a ${enTexto}`)
})

test('empezar por el término pesa más que contenerlo en medio', () => {
  const alPrincipio = puntuar({ titulo: 'Ditaires', secundario: '', termino: 'dita' })
  const enMedio = puntuar({ titulo: 'Casa Ditaires', secundario: '', termino: 'dita' })
  const dentroDeUnaPalabra = puntuar({
    titulo: 'Feria de emprendimiento',
    secundario: '',
    termino: 'di',
  })

  assert.ok(alPrincipio > enMedio)
  assert.ok(enMedio > dentroDeUnaPalabra)
})

test('el destacado y la calificación desempatan, no deciden', () => {
  const bueno = puntuar({ titulo: 'Casa Ditaires', secundario: '', termino: 'dita', calificacion: 4.3 })
  const destacado = puntuar({
    titulo: 'Casa Ditaires',
    secundario: '',
    termino: 'dita',
    destacado: true,
    calificacion: 4.3,
  })
  const coincidenciaMejor = puntuar({ titulo: 'Ditaires', secundario: '', termino: 'dita' })

  assert.ok(destacado > bueno, 'lo destacado debe subir')
  assert.ok(coincidenciaMejor > destacado, 'pero nunca por encima de una coincidencia mejor')
})

test('lo que no coincide en ningún lado puntúa cero', () => {
  assert.equal(puntuar({ titulo: 'Casa de la Cultura', secundario: 'Teatro', termino: 'zzz' }), 0)
})

test('un término con caracteres de expresión regular no rompe la puntuación', () => {
  // «(» sin escapar reventaría el RegExp que busca el límite de palabra.
  assert.doesNotThrow(() => puntuar({ titulo: 'Casa (vieja)', secundario: '', termino: '(vieja' }))
})

test('el dispositivo se deduce del user-agent', () => {
  assert.equal(dispositivoDe('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0) Mobile/15E148'), 'MOVIL')
  assert.equal(dispositivoDe('Mozilla/5.0 (Linux; Android 14; SM-S911B) Mobile Safari'), 'MOVIL')
  assert.equal(dispositivoDe('Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X)'), 'TABLETA')
  assert.equal(dispositivoDe('Mozilla/5.0 (Linux; Android 13; SM-X700) Safari'), 'TABLETA')
  assert.equal(dispositivoDe('Mozilla/5.0 (Windows NT 10.0; Win64; x64)'), 'ESCRITORIO')
  assert.equal(dispositivoDe(''), 'ESCRITORIO')
  assert.equal(dispositivoDe(undefined), 'ESCRITORIO')
})
