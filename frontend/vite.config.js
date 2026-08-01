import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      '/api': {
        //target: 'https://s-rank-hunter-dojo.hf.space',
       // target: 'http://127.0.0.1:8000',
       // target: 'quantum-codebook-production.up.railway.app',
        changeOrigin: true,
      }
    }
  }
})
