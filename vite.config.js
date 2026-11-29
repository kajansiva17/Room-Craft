import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  base: "/Room-Craft/",
  plugins: [react()],
  server: {
    watch: { ignored: ['**/.qa/**', '**/.npm-cache/**', '**/docs/roomcraft.png'] }
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/node_modules/konva/') || id.includes('/node_modules/react-konva/')) return 'canvas'
        }
      }
    }
  },
  test: { environment: 'jsdom', setupFiles: './test/setup.js' }
})
