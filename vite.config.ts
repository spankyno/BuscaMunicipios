import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import {defineConfig} from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  optimizeDeps: {
    include: ['react-leaflet', 'leaflet'],
  },
  resolve: {
    dedupe: ['react-leaflet', 'leaflet'],
  },
});
