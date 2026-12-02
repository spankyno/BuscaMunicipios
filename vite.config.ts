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
  build: {
    rollupOptions: {
      output: {
        // Trozos de vendor separados: se cachean por independiente y se descargan en paralelo.
        manualChunks(id) {
          if (!id.includes('node_modules')) return;
          if (/node_modules\/(leaflet|react-leaflet|@react-leaflet)\//.test(id)) return 'map';
          if (/node_modules\/@supabase\//.test(id)) return 'supabase';
          if (/node_modules\/(motion|motion-dom|motion-utils|framer-motion)\//.test(id)) return 'motion';
          if (/node_modules\/(react|react-dom|scheduler)\//.test(id)) return 'react';
        },
      },
    },
  },
});
