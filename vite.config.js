import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { resolve } from 'node:path';

export default defineConfig({
  base: './',
  // two pages from one codebase: the app (index.html) and the public animation demo (demos.html)
  build: { target: 'es2020', chunkSizeWarningLimit: 900, rollupOptions: { input: { main: resolve(__dirname, 'index.html'), demos: resolve(__dirname, 'demos.html') } } },
  plugins: [
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Stride — 12-week training',
        short_name: 'Stride',
        description: 'A 12-week fat-loss training plan with a daily dashboard.',
        theme_color: '#F4F3EE',
        background_color: '#F4F3EE',
        display: 'standalone',
        orientation: 'portrait',
        start_url: './',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
        ],
      },
      workbox: { globPatterns: ['**/*.{js,css,html,woff2,svg,png}'] },
    }),
  ],
});
