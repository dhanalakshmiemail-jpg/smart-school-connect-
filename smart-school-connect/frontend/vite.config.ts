import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // Local development: forward /api to the Express server so no CORS setup is needed.
    proxy: { '/api': { target: 'http://localhost:5000', changeOrigin: true } },
  },
  build: { chunkSizeWarningLimit: 900 },
  test: { environment: 'jsdom', globals: true, setupFiles: ['./src/test/setup.ts'] },
});
