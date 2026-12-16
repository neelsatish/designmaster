import { defineConfig } from 'vite';
// Relative base so the build works from any folder (artifact host, GitHub Pages, a USB stick).
// Target es2022: the sky module (src/sky/blackhole.js) uses top-level await.
export default defineConfig({ base: './', build: { target: 'es2022', chunkSizeWarningLimit: 800 } });
