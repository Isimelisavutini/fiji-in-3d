import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { readFile } from 'node:fs/promises';

// The city game in city/ stays plain files with no build step. Only the React Three Fiber +
// WebXR scene in src/ is bundled, into vr/ (served at /vr/ next to /city/).
export default defineConfig({
  root: 'src',
  base: '/vr/',
  plugins: [
    react(),
    {
      name: 'serve-city-static-in-dev',
      configureServer(server) {
        for (const group of ['/cities', '/towns']) server.middlewares.use(group, async (req, res, next) => {
          const pathname = (req.url ?? '').split('?')[0];
          if (req.method !== 'GET' || !/^\/[a-z]+\/map\.json$/.test(pathname)) return next();
          try {
            const body = await readFile(new URL('.' + group + pathname, import.meta.url));
            res.setHeader('Content-Type', 'application/json');
            res.end(body);
          } catch (error) {
            next(error);
          }
        });
      },
    },
  ],
  build: {
    outDir: '../vr',
    emptyOutDir: true,
    chunkSizeWarningLimit: 2500,
  },
});
