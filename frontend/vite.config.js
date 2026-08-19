import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  resolve: {
    // `@` apunta a src/: los imports entre dominios se leen como rutas de negocio
    // (`@/sitios/datos/sitios.js`) en vez de cadenas de `../../..`.
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  // `strictPort`: el backend solo autoriza el origen 5173 por CORS, asi que
  // cambiar de puerto en silencio rompe el portal entero. Mejor no arrancar.
  server: { port: 5173, strictPort: true, open: true },
})
