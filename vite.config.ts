import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The city game in city/ stays plain files with no build step. Only the React Three Fiber +
// WebXR scene in src/ is bundled, into vr/ (served at /vr/ next to /city/).
export default defineConfig({
  root: 'src',
  base: '/vr/',
  plugins: [react()],
  build: {
    outDir: '../vr',
    emptyOutDir: true,
    chunkSizeWarningLimit: 2500,
  },
});
