import test from 'node:test'
import assert from 'node:assert/strict'

import { aCsv, celda, BOM, SEPARADOR } from '../src/modules/informes/informes.csv.js'
import { resolverRango, nombreArchivo, FORMATOS, DIAS_POR_DEFECTO } from '../src/modules/informes/informes.service.js'
import { CLAVES, INFORMES, catalogo } from '../src/modules/informes/informes.definiciones.js'
import { variacion, variacionEnPuntos, ventanas, PERIODOS } from '../src/modules/estadisticas/estadisticas.service.js'
import { fechaLocalISO, desdeHoraLocal } from '../src/shared/utils/fechas.js'

// --- CSV ------------------------------------------------------------------

test('el CSV lleva BOM: sin él Excel destroza los acentos', () => {
  const csv = aCsv({ columnas: [{ clave: 'a', titulo: 'Categoría' }], filas: [{ a: 'Itagüí' }] })

  assert.ok(csv.startsWith(BOM))
  assert.ok(csv.includes('Categoría'))
  assert.ok(csv.includes('Itagüí'))
})

test('las celdas con separador, comillas o saltos se entrecomillan', () => {
  assert.equal(celda('simple'), 'simple')
  assert.equal(celda(`con${SEPARADOR}separador`), `"con${SEPARADOR}separador"`)
  assert.equal(celda('dijo "hola"'), '"dijo ""hola"""')
  assert.equal(celda('dos\nrenglones'), '"dos\nrenglones"')
})

test('una celda vacía no escribe «null» ni «undefined»', () => {
  assert.equal(celda(null), '')
  assert.equal(celda(undefined), '')
  assert.equal(celda(0), '0')
  assert.equal(celda(false), 'false')
})

test('el CSV tiene una línea de cabecera y una por fila, con fin de línea de Windows', () => {
  const csv = aCsv({
    columnas: [
      { clave: 'nombre', titulo: 'Nombre' },
      { clave: 'total', titulo: 'Total' },
    ],
    filas: [
      { nombre: 'Parque Ditaires', total: 12 },
      { nombre: 'Teatro Municipal', total: 4 },
    ],
  })

  const lineas = csv.replace(BOM, '').split('\r\n').filter(Boolean)
  assert.equal(lineas.length, 3)
  assert.equal(lineas[0], `Nombre${SEPARADOR}Total`)
  assert.equal(lineas[1], `Parque Ditaires${SEPARADOR}12`)
})

test('el CSV solo escribe las columnas declaradas, en su orden', () => {
  const csv = aCsv({
    columnas: [{ clave: 'b', titulo: 'B' }, { clave: 'a', titulo: 'A' }],
    filas: [{ a: 1, b: 2, oculta: 'no debería salir' }],
  })

  assert.ok(!csv.includes('no debería salir'))
  assert.ok(csv.includes(`B${SEPARADOR}A`))
  assert.ok(csv.includes(`2${SEPARADOR}1`))
})

// --- Catálogo de informes -------------------------------------------------

test('cada informe declara título, descripción y columnas con clave', () => {
  assert.ok(CLAVES.length >= 5)

  for (const clave of CLAVES) {
    const informe = INFORMES[clave]
    assert.equal(informe.clave, clave)
    assert.match(informe.titulo, /\S/)
    assert.match(informe.descripcion, /\S/)
    assert.ok(informe.columnas.length > 0)
    assert.equal(typeof informe.cargar, 'function')

    for (const columna of informe.columnas) {
      assert.match(columna.clave, /^\w+$/)
      assert.match(columna.titulo, /\S/)
    }
  }
})

test('ningún informe repite la clave de una columna', () => {
  for (const clave of CLAVES) {
    const claves = INFORMES[clave].columnas.map((c) => c.clave)
    assert.equal(new Set(claves).size, claves.length, `«${clave}» repite una columna`)
  }
})

test('el catálogo dice cuáles piden rango de fechas', () => {
  const lista = catalogo()
  assert.equal(lista.length, CLAVES.length)
  /// El inventario es una fotografía del momento, no de un periodo.
  assert.equal(lista.find((i) => i.clave === 'inventario').conRango, false)
  assert.equal(lista.find((i) => i.clave === 'pqrs').conRango, true)
})

// --- Rango de fechas ------------------------------------------------------

test('«hasta» incluye el día entero, no se corta a medianoche', () => {
  const { hasta } = resolverRango(desdeHoraLocal('2026-08-01'), desdeHoraLocal('2026-08-31'))

  /// El último instante incluido sigue siendo el 31 en hora de Colombia.
  assert.equal(fechaLocalISO(hasta), '2026-08-31')
  assert.ok(hasta > desdeHoraLocal('2026-08-31', '23:58'))
})

test('sin fechas, el rango son los últimos treinta días', () => {
  const { desde, hasta } = resolverRango()
  const dias = Math.round((hasta - desde) / 86_400_000)

  assert.equal(dias, DIAS_POR_DEFECTO)
})

test('un rango invertido se rechaza en español', () => {
  assert.throws(
    () => resolverRango(desdeHoraLocal('2026-08-31'), desdeHoraLocal('2026-08-01')),
    /anterior a la final/,
  )
})

test('el nombre del archivo lleva las fechas leídas en Colombia', () => {
  const rango = resolverRango(desdeHoraLocal('2026-08-01'), desdeHoraLocal('2026-08-31'))
  const nombre = nombreArchivo({ clave: 'pqrs', rango }, 'xlsx')

  /// El fin del 31 en Bogotá ya es 1 de septiembre en UTC: leerlo así pondría
  /// en el nombre un mes que el informe no abarca.
  assert.equal(nombre, 'turismo-itagui-pqrs-2026-08-01_2026-08-31.xlsx')
})

test('un informe sin rango se nombra con la fecha de hoy', () => {
  const nombre = nombreArchivo({ clave: 'inventario', rango: null }, 'csv')
  assert.match(nombre, /^turismo-itagui-inventario-\d{4}-\d{2}-\d{2}\.csv$/)
})

test('cada formato declara su extensión y su tipo MIME', () => {
  assert.equal(FORMATOS.xlsx.extension, 'xlsx')
  assert.match(FORMATOS.xlsx.mime, /spreadsheetml/)
  assert.match(FORMATOS.pdf.mime, /application\/pdf/)
  assert.match(FORMATOS.csv.mime, /charset=utf-8/)
})

// --- Variaciones ----------------------------------------------------------

test('la variación se escribe con coma decimal y su signo', () => {
  assert.equal(variacion(112, 100).texto, '+12,0 %')
  assert.equal(variacion(88, 100).texto, '−12,0 %')
  assert.equal(variacion(100, 100).texto, '+0,0 %')
})

test('sin datos previos no se inventa un porcentaje', () => {
  const nueva = variacion(300, 0)

  /// Pasar de cero a trescientos no es «+Infinity %».
  assert.equal(nueva.porcentaje, null)
  assert.match(nueva.texto, /Sin datos del periodo anterior/)
  assert.equal(variacion(0, 0).texto, 'Sin datos')
})

test('lo que ya es un porcentaje varía en puntos, no en porcentaje', () => {
  assert.equal(variacionEnPuntos(71, 67).texto, '+4,0 pp')
  assert.equal(variacionEnPuntos(64, 67).texto, '−3,0 pp')
})

test('la variación dice si sube o baja, para pintarla', () => {
  assert.equal(variacion(120, 100).sube, true)
  assert.equal(variacion(80, 100).sube, false)
})

// --- Ventanas de comparación ----------------------------------------------

test('el periodo anterior tiene el mismo largo y termina donde empieza el actual', () => {
  const v = ventanas('30d')

  assert.equal(Math.round((v.hasta - v.desde) / 86_400_000), 30)
  assert.equal(Math.round((v.anterior.hasta - v.anterior.desde) / 86_400_000), 30)
  assert.equal(v.anterior.hasta.getTime(), v.desde.getTime())
})

test('cada periodo del panel trae su largo y su granularidad', () => {
  for (const clave of Object.keys(PERIODOS)) {
    const v = ventanas(clave)
    assert.equal(v.dias, PERIODOS[clave].dias)
    assert.ok(['dia', 'mes'].includes(v.granularidad))
    assert.match(v.texto, /\S/)
  }
})

test('la vista de un año se agrupa por mes, no por día', () => {
  assert.equal(ventanas('12m').granularidad, 'mes')
  assert.equal(ventanas('7d').granularidad, 'dia')
})

test('un periodo desconocido no revienta: cae en treinta días', () => {
  assert.equal(ventanas('lo-que-sea').dias, 30)
})

test('la ventana llega hasta el final del día de hoy', () => {
  const v = ventanas('7d', desdeHoraLocal('2026-08-06', '15:00'))

  /// El corte superior es la medianoche del 7: hoy entra completo.
  assert.equal(fechaLocalISO(new Date(v.hasta.getTime() - 1)), '2026-08-06')
  assert.equal(fechaLocalISO(v.desde), '2026-07-31')
})
