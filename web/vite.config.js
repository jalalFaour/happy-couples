import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import { fileURLToPath, URL } from 'node:url';

const apiProxy = {
  '/api': 'http://localhost:4000',
  '/api-docs': 'http://localhost:4000',
  '/share': 'http://localhost:4000',
  '/robots.txt': 'http://localhost:4000',
  '/sitemap.xml': 'http://localhost:4000',
  // Production base path (Alwaysdata). Strips the prefix so requests reach the
  // local API routes (/api, /health, /share, ...) during development.
  '/happy_couples': {
    target: 'http://localhost:4000',
    changeOrigin: true,
    rewrite: (path) => path.replace(/^\/happy_couples/, '')
  }
};

export default defineConfig({
  base: '/happy_couples_store/',
  plugins: [vue()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  server: {
    port: 5173,
    proxy: apiProxy
  },
  preview: {
    port: 4173,
    proxy: apiProxy
  },
  build: {
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        manualChunks: {
          vue: ['vue', 'vue-router', 'pinia'],
          charts: ['chart.js', 'vue-chartjs']
        }
      }
    }
  }
});
