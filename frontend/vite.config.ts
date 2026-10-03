import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, loadEnv } from 'vite'

const root = resolve(import.meta.dirname, '..')

export default defineConfig(({ mode }) => ({
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'hirame-licenses',
      apply: 'build',
      generateBundle() {
        for (const fileName of ['LICENSE', 'THIRD_PARTY_NOTICES.txt']) {
          const source = readFileSync(resolve(root, fileName))
          this.emitFile({ type: 'asset', fileName, source })
        }
      },
    },
  ],
  envDir: '..',
  build: {
    license: { fileName: 'licenses/dependencies.md' },
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'canvas-engine', test: /[\\/]node_modules[\\/](konva|react-konva)[\\/]/ },
            {
              name: 'react-renderers',
              test: /[\\/]node_modules[\\/](react|react-dom|react-reconciler|scheduler)[\\/]/,
            },
          ],
        },
      },
    },
  },
  server: {
    fs: {
      allow: [import.meta.dirname, resolve(root, 'packages/shared'), resolve(root, 'node_modules')],
    },
    proxy: { '/api': loadEnv(mode, root, 'HIRAME_').HIRAME_API_PROXY_TARGET ?? 'http://127.0.0.1:4000' },
  },
}))
