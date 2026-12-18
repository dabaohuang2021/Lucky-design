import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  build: {
    rolldownOptions: {
      input: { main: 'index.html', integration: 'integration-demo.html', narrative: 'narrative.html' },
    },
  },
  server: {
    host: '127.0.0.1',
    port: 4175,
    strictPort: true,
  },
})
