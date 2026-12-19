import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'path'
import { tmpdir } from 'os'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  base: '/70-30-app/',
  cacheDir: resolve(tmpdir(), '.vite-70-30'),
  server: {
    host: true,
  },
  test: {
    globals: true,
    // Unit tests live in src/. The Playwright specs in e2e/ run under `npx playwright test`, not vitest.
    include: ['src/**/*.{test,spec}.{js,jsx}'],
    environment: 'jsdom',
    setupFiles: './src/setupTests.js',
  },
})
