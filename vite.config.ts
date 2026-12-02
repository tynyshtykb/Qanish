import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// `base: './'` makes the build work from any sub-path (GitHub Pages project
// sites such as https://<user>.github.io/satbayev-map/) and on Vercel.
// The app uses HashRouter, so no server rewrites are needed.
const has = (id: string, pkgs: string[]) => pkgs.some((p) => id.includes(`/node_modules/${p}/`));

export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    target: 'es2020',
    chunkSizeWarningLimit: 1000,
    rollupOptions: {
      output: {
        // Function form: React lives in ONE chunk that every vendor chunk imports,
        // so no chunk ever reads React before it is evaluated (circular import → "useContext of null").
        manualChunks(id: string) {
          const p = id.replace(/\\/g, '/');
          if (!p.includes('/node_modules/')) return undefined;
          if (has(p, ['react', 'react-dom', 'scheduler', 'react-is', 'use-sync-external-store', 'prop-types'])) return 'react';
          if (has(p, ['maplibre-gl', 'react-map-gl', '@mapbox/point-geometry', 'supercluster', 'kdbush', 'earcut', 'geojson-vt', 'pbf', 'potpack', 'quickselect', 'tinyqueue', 'vt-pbf', 'murmurhash-js', 'gl-matrix', '@maplibre', '@mapbox'])) return 'maplibre';
          if (has(p, ['leaflet', 'react-leaflet', '@react-leaflet'])) return 'leaflet';
          if (has(p, ['recharts', 'd3-array', 'd3-scale', 'd3-shape', 'd3-path', 'd3-interpolate', 'd3-color', 'd3-format', 'd3-time', 'd3-time-format', 'victory-vendor', 'lodash', 'decimal.js-light', 'recharts-scale', 'react-smooth', 'fast-equals', 'tiny-invariant', 'clsx'])) return 'charts';
          if (has(p, ['framer-motion', 'motion-dom', 'motion-utils'])) return 'motion';
          return undefined;
        },
      },
    },
  },
});
