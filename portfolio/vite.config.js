import { defineConfig } from 'vite';
import { resolve } from 'node:path';
// Relative base so the build works from any folder (artifact host, GitHub Pages, a USB stick).
// Three pages: the site; table.html, the version where the pieces pour out of the laptop onto the deck (Neel is comparing the
// two); and mocks.html (layout mocks, kept apart from the site).
export default defineConfig({
  base: './',
  build: { chunkSizeWarningLimit: 800, rollupOptions: { input: { main: resolve(import.meta.dirname, 'index.html'), table: resolve(import.meta.dirname, 'table.html'), mocks: resolve(import.meta.dirname, 'mocks.html') } } },
});
