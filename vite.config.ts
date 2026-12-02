import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// `base: './'` makes the build work from any sub-path (GitHub Pages project
// sites such as https://<user>.github.io/satbayev-map/) and on Vercel.
// The app uses HashRouter, so no server rewrites are needed.
export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    target: 'es2020',
    chunkSizeWarningLimit: 1000,
    rollupOptions: {
      output: {
        manualChunks: {
          // React in its own chunk so the vendor chunks never import it back from the entry (circular → "useContext of null")
          react: ['react', 'react-dom', 'react/jsx-runtime', 'scheduler'],
          leaflet: ['leaflet', 'react-leaflet'],
          maplibre: ['maplibre-gl', 'react-map-gl/maplibre'],
          charts: ['recharts'],
          motion: ['framer-motion'],
        },
      },
    },
  },
});
