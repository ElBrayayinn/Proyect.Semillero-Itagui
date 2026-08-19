import test from 'node:test'
import assert from 'node:assert/strict'

import { escapar, marcaDeTiempo, urlset, indice, MAXIMO_URLS } from '../src/modules/seo/seo.xml.js'
import { PAGINAS, VEDADAS, SECCIONES } from '../src/modules/seo/seo.service.js'

// --- Serializacion --------------------------------------------------------

test('los caracteres reservados del XML se escapan', () => {
  assert.equal(escapar('sitios?categoria=parques&q=a'), 'sitios?categoria=parques&amp;q=a')
  assert.equal(escapar('<script>'), '&lt;script&gt;')
  assert.equal(escapar('dijo "hola"'), 'dijo &quot;hola&quot;')
  assert.equal(escapar(null), '')
})

test('el urlset abre y cierra con el espacio de nombres del protocolo', () => {
  const xml = urlset([{ url: 'https://turismo.itagui.gov.co/' }])

  assert.ok(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>'))
  assert.ok(xml.includes('xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"'))
  assert.ok(xml.trimEnd().endsWith('</urlset>'))
})

test('cada entrada escribe loc, lastmod, changefreq y priority', () => {
  const xml = urlset([
    {
      url: 'https://turismo.itagui.gov.co/sitios/parque-ditaires',
      lastmod: new Date('2026-08-01T15:00:00Z'),
      cambia: 'weekly',
      prioridad: 0.9,
    },
  ])

  assert.ok(xml.includes('<loc>https://turismo.itagui.gov.co/sitios/parque-ditaires</loc>'))
  assert.ok(xml.includes('<lastmod>2026-08-01T15:00:00.000Z</lastmod>'))
  assert.ok(xml.includes('<changefreq>weekly</changefreq>'))
  /// Un decimal exacto: «0.9», nunca «0.8999999999999999».
  assert.ok(xml.includes('<priority>0.9</priority>'))
})

test('una fecha inválida no escribe un lastmod roto', () => {
  assert.equal(marcaDeTiempo(new Date('vaya')), null)
  assert.equal(marcaDeTiempo(null), null)

  const xml = urlset([{ url: 'https://turismo.itagui.gov.co/', lastmod: null }])
  assert.ok(!xml.includes('<lastmod>'))
})

test('el hreflang solo aparece cuando hay traducción', () => {
  const con = urlset([
    {
      url: 'https://turismo.itagui.gov.co/sitios/a',
      alternativas: [
        { idioma: 'es-CO', url: 'https://turismo.itagui.gov.co/sitios/a' },
        { idioma: 'en', url: 'https://turismo.itagui.gov.co/en/sitios/a' },
      ],
    },
  ])
  const sin = urlset([{ url: 'https://turismo.itagui.gov.co/sitios/b' }])

  assert.ok(con.includes('xmlns:xhtml='))
  assert.ok(con.includes('hreflang="en"'))
  /// Declarar una alternativa que no existe manda al robot a un 404.
  assert.ok(!sin.includes('<xhtml:link'))
})

test('el sitemap se corta en el tope del protocolo', () => {
  const muchas = Array.from({ length: MAXIMO_URLS + 10 }, (_, i) => ({ url: `https://x.co/${i}` }))
  const xml = urlset(muchas)

  assert.equal(xml.split('<url>').length - 1, MAXIMO_URLS)
})

test('un sitemap vacío sigue siendo XML válido', () => {
  const xml = urlset([])

  assert.ok(xml.includes('<urlset'))
  assert.ok(xml.includes('</urlset>'))
  assert.ok(!xml.includes('<url>'))
})

test('el índice apunta a un sitemap por sección', () => {
  const xml = indice([
    { url: 'https://api.itagui.gov.co/sitemap-sitios.xml', lastmod: new Date('2026-08-01T00:00:00Z') },
  ])

  assert.ok(xml.includes('<sitemapindex'))
  assert.ok(xml.includes('<sitemap>'))
  assert.ok(xml.includes('sitemap-sitios.xml'))
  assert.ok(!xml.includes('<url>'))
})

// --- Paginas fijas y robots -----------------------------------------------

test('la portada es la de mayor prioridad y ninguna ruta se repite', () => {
  const rutas = PAGINAS.map((p) => p.ruta)

  assert.equal(new Set(rutas).size, rutas.length)
  assert.equal(Math.max(...PAGINAS.map((p) => p.prioridad)), PAGINAS[0].prioridad)
  assert.equal(PAGINAS[0].ruta, '/')
})

test('las páginas sin contenido indexable no entran al sitemap', () => {
  const rutas = PAGINAS.map((p) => p.ruta)

  /// Privada por código, resultados duplicados, pantalla de paso y catálogo.
  for (const fuera of ['/mi-recorrido', '/buscar', '/confirmacion', '/pantallas', '/carga']) {
    assert.ok(!rutas.includes(fuera), `«${fuera}» no debería estar en el sitemap`)
  }
})

test('ninguna ruta del sitemap está a la vez vedada al robot', () => {
  for (const pagina of PAGINAS) {
    const chocada = VEDADAS.find((v) => pagina.ruta === v || pagina.ruta.startsWith(`${v}/`))
    assert.equal(chocada, undefined, `«${pagina.ruta}» se ofrece y se prohíbe a la vez`)
  }
})

test('el panel y sus datos quedan fuera del rastreo', () => {
  assert.ok(VEDADAS.includes('/admin'))
  assert.ok(VEDADAS.includes('/api/admin'))
})

test('el índice cubre todas las secciones declaradas', () => {
  assert.deepEqual(SECCIONES, ['paginas', 'sitios', 'eventos', 'recorridos', 'categorias'])
})
