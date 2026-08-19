/**
 * Comprueba qué fotografías del diseño ya están en `public/assets/`.
 *
 * Uso: npm run assets
 */
import { existsSync, statSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..')
const carpeta = join(raiz, 'public', 'assets')

/** Los 16 archivos que referencia `Turismo Itagui.dc.html`. */
const ESPERADOS = [
  'agua.png',
  'atardecer.png',
  'bosque.png',
  'calle-centro.png',
  'ciudad-valle.png',
  'interior.png',
  'lluvia.png',
  'mercado.png',
  'mirador.png',
  'noche.png',
  'parque.png',
  'patrimonio.png',
  'quebrada.png',
  'sur-tarde.png',
  'valle-amanecer.png',
  'valle-neblina.png',
]

const presentes = []
const faltantes = []

for (const nombre of ESPERADOS) {
  const ruta = join(carpeta, nombre)
  if (existsSync(ruta)) {
    presentes.push({ nombre, kb: Math.round(statSync(ruta).size / 1024) })
  } else {
    faltantes.push(nombre)
  }
}

console.log(`\nFotografías del diseño en public/assets/\n`)

for (const p of presentes) {
  console.log(`  ✓ ${p.nombre.padEnd(22)} ${p.kb} KB`)
}
for (const f of faltantes) {
  console.log(`  · ${f.padEnd(22)} falta`)
}

console.log(`\n${presentes.length} de ${ESPERADOS.length} presentes.`)

if (faltantes.length) {
  console.log(
    `\nLas que faltan se ven como marcador degradado con el pie de foto.\n` +
      `Descárgalas del proyecto de diseño y déjalas aquí con el mismo nombre:\n` +
      `https://claude.ai/design/p/d819fcef-09fb-4844-89df-ead2daa073b5\n`
  )
}
