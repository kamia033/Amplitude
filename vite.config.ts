import { defineConfig, type Plugin } from 'vite';
import { svelte, vitePreprocess } from '@sveltejs/vite-plugin-svelte';

// webOS laster appen fra file://, hvor module-script med crossorigin feiler.
const webosHtml = (): Plugin => ({
  name: 'webos-html',
  enforce: 'post',
  transformIndexHtml(html) {
    return html
      .replace(/<script type="module" crossorigin/g, '<script defer')
      .replace(/ crossorigin/g, '');
  },
});

export default defineConfig({
  base: './',
  plugins: [svelte({ preprocess: vitePreprocess() }), webosHtml()],
  build: {
    target: 'chrome108',
    cssTarget: 'chrome108',
    modulePreload: false,
    cssCodeSplit: false,
    rollupOptions: {
      output: { format: 'iife', inlineDynamicImports: true },
    },
  },
});
