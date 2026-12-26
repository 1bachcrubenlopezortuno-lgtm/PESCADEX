/// <reference types="vitest" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      workbox: {
        globPatterns: ['**/*.{js,css,html,woff2}'],
        runtimeCaching: [
          {
            // Fotos ya vistas: disponibles sin cobertura. La firma de la URL cambia; la foto no.
            urlPattern: /\/storage\/v1\/object\/sign\/catch-photos\//,
            handler: 'CacheFirst',
            options: { cacheName: 'fotos', matchOptions: { ignoreSearch: true }, expiration: { maxEntries: 120, purgeOnQuotaError: true }, cacheableResponse: { statuses: [0, 200] } },
          },
        ],
      },
      includeAssets: ['icons/apple-touch-icon.png'],
      manifest: {
        id: '/',
        name: 'Pescadex',
        short_name: 'Pescadex',
        description: 'El álbum de peces del grupo',
        lang: 'es',
        display: 'standalone',
        start_url: '/',
        scope: '/',
        orientation: 'portrait',
        categories: ['sports', 'lifestyle'],
        background_color: '#071b3f',
        theme_color: '#0d4a9c',
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  optimizeDeps: { include: ['piexifjs', 'browser-image-compression'] },
  test: { globals: true },
});
