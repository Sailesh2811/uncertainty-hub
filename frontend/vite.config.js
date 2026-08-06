import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      '/api': {
        // Production : target: 'quantum-codebook-production.up.railway.app',
        // Local Deployment : taget: 'localhost:8000,
        target: 'quantum-codebook-production.up.railway.app',
        changeOrigin: true,
      }
    }
  }
})
