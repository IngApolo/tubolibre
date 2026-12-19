import { defineConfig } from 'vite';
// GitHub Pages sirve la carpeta /docs de la rama main
export default defineConfig({ base: './', build: { outDir: 'docs', chunkSizeWarningLimit: 900 } });
