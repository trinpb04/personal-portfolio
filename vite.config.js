import { resolve } from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],
  // SQL practice: PGlite ships its own wasm/data files and must not be pre-bundled;
  // the SQL worker lazy-loads engines, which needs ES-module workers.
  optimizeDeps: {
    exclude: ['@electric-sql/pglite'],
  },
  worker: {
    format: 'es',
  },
  build: {
    rollupOptions: {
      // Two pages: the portfolio (/) and the learning hub (/learn/).
      // Each gets its own bundle, so the hub adds no weight to the portfolio.
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        learn: resolve(import.meta.dirname, 'learn/index.html'),
      },
    },
  },
})
