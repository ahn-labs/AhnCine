import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  // GitHub Actions sets VITE_BASE_PATH=/AhnsCine/ for GitHub Pages; Netlify and local dev use '/'
  base: process.env.VITE_BASE_PATH || '/',
  plugins: [react(), tailwindcss()],
})
