import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    // The Three.js scene is one lazily-loaded chunk (~250 KB gzipped) that is
    // fetched after first paint, so the default 500 KB warning doesn't apply.
    chunkSizeWarningLimit: 1000,
  },
});
