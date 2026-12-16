import path from 'node:path'
import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const rootDir = path.dirname(fileURLToPath(import.meta.url))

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
  },
})
