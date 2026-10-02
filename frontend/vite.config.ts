import { resolve } from 'node:path'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss()],
  envDir: '..',
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'canvas-engine', test: /[\\/]node_modules[\\/](konva|react-konva)[\\/]/ },
            { name: 'react-renderers', test: /[\\/]node_modules[\\/](react|react-dom|react-reconciler|scheduler)[\\/]/ },
          ],
        },
      },
    },
  },
  server: {
    fs: { allow: [resolve(import.meta.dirname, '..')] },
    proxy: { '/api': loadEnv(mode, resolve(import.meta.dirname, '..'), 'HIRAME_').HIRAME_API_PROXY_TARGET ?? 'http://127.0.0.1:4000' },
  },
}))
