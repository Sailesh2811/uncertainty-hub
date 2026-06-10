import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      '/api': {

        target: 'https://s-rank-hunter-dojo.hf.space',
       // target: 'http://localhost:8000',
        //target: 'https://s-rank-hunter-dojo.hf.space',
        changeOrigin: true,
      }
    }
  }
})
