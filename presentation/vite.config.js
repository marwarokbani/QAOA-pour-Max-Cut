import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base './' : le dossier dist/ fonctionne ouvert depuis n'importe quel emplacement
export default defineConfig({
  plugins: [react()],
  base: './',
})
