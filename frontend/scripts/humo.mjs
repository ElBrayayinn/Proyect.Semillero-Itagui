/* Compila `humo.jsx` para servidor y lo ejecuta. Sin navegador ni dependencias
   extra: si una vista lanza al renderizar, aquí se ve. */
import { build } from 'vite'
import { rm } from 'node:fs/promises'
import { fileURLToPath, pathToFileURL, URL } from 'node:url'

const salida = fileURLToPath(new URL('../node_modules/.humo', import.meta.url))

await build({
  logLevel: 'warn',
  build: {
    ssr: fileURLToPath(new URL('./humo.jsx', import.meta.url)),
    outDir: salida,
    emptyOutDir: true,
    // El CSS no interviene en el render de servidor.
    cssCodeSplit: false,
  },
})

const { run } = await import(pathToFileURL(`${salida}/humo.js`).href)
const { total, ok, errores } = run()

console.log(`Rutas: ${total} · correctas: ${ok} · fallos: ${errores.length}`)
if (errores.length) {
  for (const e of errores) console.log('  ✗', e)
  process.exitCode = 1
}

await rm(salida, { recursive: true, force: true })
