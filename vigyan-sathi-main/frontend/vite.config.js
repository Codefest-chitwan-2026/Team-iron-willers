import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

import { cloudflare } from "@cloudflare/vite-plugin";

// https://vite.dev/config/

export default defineConfig({
  plugins: [react(), cloudflare()],
  build: {
    rolldownOptions: {
      onwarn(warning, defaultHandler) {
        if (warning.code === 'EVAL' && warning.id && warning.id.includes('lottie')) {
          return;
        }
        defaultHandler(warning);
      }
    }
  }
})