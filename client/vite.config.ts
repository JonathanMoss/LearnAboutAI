import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
    },
  },
  build: {
    target: 'es2022',
    outDir: 'dist',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (
            id.includes('node_modules/react/') ||
            id.includes('node_modules/react-dom/') ||
            id.includes('node_modules/scheduler/') ||
            id.includes('node_modules/lucide-react/')
          ) {
            return 'vendor';
          }
          if (
            id.includes('/packages/shared/dist/data/modules/') ||
            id.includes('/packages/shared/src/data/modules/') ||
            id.includes('/src/data/resourcesCoreGuides') ||
            id.includes('/src/data/resourcesDevGuides')
          ) {
            return 'curriculum';
          }
          return undefined;
        },
      },
    },
  },
});
