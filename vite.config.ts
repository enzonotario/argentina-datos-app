import path from 'node:path'
import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const rootDir = path.dirname(fileURLToPath(import.meta.url))

const ASSET_SALT = '.r2'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(rootDir, './src'),
    },
  },
  build: {
    // Modular echarts async chunk (~580–650 KB) is expected; keep the main
    // entry well under the default 500 KB limit (lazy routes + echarts/core).
    chunkSizeWarningLimit: 700,
    rollupOptions: {
      output: {
        // `ASSET_SALT` changes every emitted filename. Bump it only to escape CDN
        // entries that cached a broken response (e.g. a 404 from a deploy).
        entryFileNames: `assets/[name]-[hash]${ASSET_SALT}.js`,
        chunkFileNames: `assets/[name]-[hash]${ASSET_SALT}.js`,
        assetFileNames: `assets/[name]-[hash]${ASSET_SALT}[extname]`,
      },
    },
  },
})
