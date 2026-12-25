import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import { VitePWA } from 'vite-plugin-pwa';

// Tout est gardé sur le téléphone dès la première visite : l'application marche ensuite sans réseau.
export default defineConfig({
  plugins: [preact(), VitePWA({
    registerType: 'autoUpdate', injectRegister: false, manifest: false,
    workbox: { runtimeCaching: [{ urlPattern: ({ url }) => url.pathname.startsWith('/bible/'), handler: 'CacheFirst', options: { cacheName: 'debout-bible' } }], clientsClaim: true, skipWaiting: true, globPatterns: ['**/*.{js,css,html,woff2,png,webmanifest}'], navigateFallback: '/index.html', navigateFallbackDenylist: [/^\/bible\//] },
  })],
  build: { target: 'es2019', assetsInlineLimit: 0, assetsDir: 'app' },
});
