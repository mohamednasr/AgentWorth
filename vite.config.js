import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';

// Keep Vite's writable cache outside node_modules, which may be root-owned.
export default defineConfig({
  plugins: [react()],
  cacheDir: '.vite-cache',
  // Relative asset paths support both a Pages project site and local preview.
  base: './',
});
