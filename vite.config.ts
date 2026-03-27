import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import yaml from '@rollup/plugin-yaml';

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(), yaml()
  ],
  server: {
    proxy: {
      '/api': {
        target: 'http://api.steefun.com',
        changeOrigin: true,
      }
    }
  }
})
