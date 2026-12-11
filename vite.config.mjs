import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  // Relative asset paths, so the built index.html also loads from file:// inside Electron.
  base: './',
  build: {
    outDir: 'dist'
  }
})
