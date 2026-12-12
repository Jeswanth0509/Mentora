import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// The backend port can be changed with PORT in .env; the proxy lets the browser call /api on the same origin.
const apiPort = process.env.PORT ?? '8787'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: { '/api': `http://localhost:${apiPort}` },
  },
})
