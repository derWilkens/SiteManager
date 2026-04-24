import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],
  server: {
    watch: {
      ignored: ['**/test-results/**', '**/playwright-report/**', '**/debug-failure.html', '**/debug-after-fill.png', '**/.agents/**', '**/*.txt'],
    },
  },
})
