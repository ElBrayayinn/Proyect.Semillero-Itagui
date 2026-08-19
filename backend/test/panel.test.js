import test from 'node:test'
import assert from 'node:assert/strict'

import { resumirCambio } from '../src/modules/sitios/sitios.admin.service.js'
import { pesoLegible } from '../src/modules/media/media.service.js'
import { marcadoresDe, MARCADORES } from '../src/modules/plantillas/plantillas.service.js'
import { redactar } from '../src/modules/auditoria/auditoria.service.js'
import { PLANTILLAS_RESPUESTA } from '../prisma/datos/contenido.js'

// --- Historial de la ficha ------------------------------------------------

test('el resumen del cambio nombra los campos en español', () => {
  const antes = { nombre: 'Parque Ditaires', horarios: [], seoTitulo: null }
  const despues = { horarios: [{ dia: 1 }], seoTitulo: 'Parque Ditaires' }

  assert.equal(resumirCambio(antes, despues), 'Horarios y SEO')
})

test('un guardado sin cambios lo dice, en vez de inventar un resumen', () => {
  const ficha = { nombre: 'Museo MAI', entradilla: 'Arte contemporáneo' }
  assert.equal(resumirCambio(ficha, { nombre: 'Museo MAI' }), 'Sin cambios')
})

test('el resumen no cuenta el propio campo de resumen', () => {
  const resumen = resumirCambio({ nombre: 'A' }, { nombre: 'B', resumenCambio: 'lo que sea' })
  assert.equal(resumen, 'Nombre')
})

test('varios campos se enumeran con «y» antes del último', () => {
  const resumen = resumirCambio(
    { telefono: null, galeria: [], seoTitulo: null },
    { telefono: '604', galeria: [1, 2], seoTitulo: 'X' },
  )
  assert.equal(resumen, 'Teléfono, galería y SEO')
})

// --- Banco de archivos ----------------------------------------------------

test('el peso se lee en la unidad que corresponde y con coma decimal', () => {
  assert.equal(pesoLegible(850 * 1024), '850 KB')
  assert.equal(pesoLegible(2.4 * 1024 * 1024), '2,4 MB')
  assert.equal(pesoLegible(3 * 1024 * 1024 * 1024), '3,0 GB')
})

test('un archivo diminuto no se muestra como 0 KB', () => {
  assert.equal(pesoLegible(120), '1 KB')
  assert.equal(pesoLegible(0), '1 KB')
})

// --- Plantillas de respuesta ----------------------------------------------

test('los marcadores del cuerpo se detectan sin repetirse', () => {
  const cuerpo = 'Hola {{nombre}}, su radicado {{radicado}}. Gracias, {{nombre}}.'
  assert.deepEqual(marcadoresDe(cuerpo), ['nombre', 'radicado'])
})

test('las plantillas que se siembran solo usan marcadores conocidos', () => {
  for (const plantilla of PLANTILLAS_RESPUESTA) {
    for (const marcador of marcadoresDe(plantilla.cuerpo)) {
      assert.ok(
        marcador in MARCADORES,
        `«${plantilla.nombre}» usa {{${marcador}}}, que el panel no sabría reemplazar`,
      )
    }
  }
})

// --- Auditoría ------------------------------------------------------------

test('la auditoría se lee como una frase, no como un código', () => {
  const registro = {
    usuario: { nombreCompleto: 'Paula Andrea Restrepo' },
    accion: 'publicar',
    entidad: 'sitio',
    cambios: { despues: { nombre: 'Parque Ditaires' } },
  }

  assert.equal(redactar(registro), 'Paula Andrea Restrepo publicó la ficha «Parque Ditaires»')
})

test('sin nombre en el diff, la frase sigue teniendo sentido', () => {
  const registro = {
    usuario: { nombreCompleto: 'Camilo Estrada Ochoa' },
    accion: 'actualizar',
    entidad: 'evento',
    cambios: { antes: { estado: 'BORRADOR' } },
  }

  assert.equal(redactar(registro), 'Camilo Estrada Ochoa actualizó el evento')
})

test('las acciones sobre la propia cuenta no llevan complemento', () => {
  const registro = {
    usuario: { nombreCompleto: 'Marta Lucía Ríos' },
    accion: 'iniciar-sesion',
    entidad: 'usuario',
    cambios: null,
  }

  assert.equal(redactar(registro), 'Marta Lucía Ríos inició sesión')
})

test('un movimiento sin usuario no deja la frase coja', () => {
  const registro = { accion: 'crear', entidad: 'pqrs', cambios: { despues: { radicado: 'PQRS-2026-0001' } } }
  assert.equal(redactar(registro), 'Alguien creó la PQRS «PQRS-2026-0001»')
})
