import { defineConfig } from 'vite';
import { resolve } from 'node:path';
// Relative base so the build works from any folder (artifact host, GitHub Pages, a USB stick).
// Two pages: the site, and mocks.html (layout mocks to compare, kept apart from the site).
export default defineConfig({
  base: './',
  build: { chunkSizeWarningLimit: 800, rollupOptions: { input: { main: resolve(import.meta.dirname, 'index.html'), mocks: resolve(import.meta.dirname, 'mocks.html') } } },
});
