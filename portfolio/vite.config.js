import { defineConfig } from 'vite';
// Relative base so the build works from any folder (artifact host, GitHub Pages, a USB stick).
export default defineConfig({ base: './', build: { chunkSizeWarningLimit: 800 } });
