import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5180,
    strictPort: true,
    // El frontend llama a /api/... y Vite lo reenvía al backend (local: 4000, Docker: backend:3000).
    proxy: { '/api': process.env.VITE_API_TARGET ?? 'http://localhost:4000' },
  },
})
