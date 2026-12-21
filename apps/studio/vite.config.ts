import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import path from 'node:path'

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@shared': path.resolve(import.meta.dirname, '../../shared'),
    },
  },
  server: {
    fs: {
      allow: [path.resolve(import.meta.dirname, '../..')],
    },
  },
  test: {
    environment: 'node',
  },
})
