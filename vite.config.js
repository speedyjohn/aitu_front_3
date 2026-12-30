import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { apiMiddleware } from './server/middleware.js'

const api = {
  name: 'demo-api',
  configureServer: (server) => void server.middlewares.use('/api', apiMiddleware()),
  configurePreviewServer: (server) => void server.middlewares.use('/api', apiMiddleware()),
}

export default defineConfig({
  plugins: [react(), api],
  test: {
    environment: 'jsdom',
    setupFiles: './tests/setup.js',
  },
})
