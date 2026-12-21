import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';

// Local preview only. The course builds app/ itself, with its own settings.
// Keep Vite's writable cache outside node_modules, which may be root-owned.
export default defineConfig({plugins: [react()], cacheDir: '.vite-cache'});
