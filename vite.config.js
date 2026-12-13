import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base './' so the build also runs from any folder (and inside a Claude artifact)
export default defineConfig({
  base: './',
  plugins: [react()],
})
