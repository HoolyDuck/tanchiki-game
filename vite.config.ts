import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    // Phaser alone is ~1.5 MB minified (~420 KB gzip); the default 500 KB warning would always fire.
    chunkSizeWarningLimit: 1800,
  },
});
