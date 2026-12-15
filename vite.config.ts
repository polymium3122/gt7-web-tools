import { defineConfig } from 'vite';

// Real HTML entry points work on static hosts without routing rewrites.
export default defineConfig({
  base: './',
  build: { rollupOptions: { input: { home: 'index.html', settings: 'settings.html', cars: 'cars.html', presets: 'presets.html', saved: 'saved.html' } } },
});
