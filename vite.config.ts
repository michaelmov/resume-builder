/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { defineConfig } from 'vitest/config';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      // `prompt`, not `autoUpdate`: an automatic reload could land while an
      // edit is still waiting on its auto-save debounce. The user reloads from
      // `UpdatePrompt` instead, and clicking it blurs the field — which is
      // what flushes a pending edit.
      registerType: 'prompt',
      // Icons, favicon links and theme-color are generated from
      // `public/favicon.svg` by `pwa-assets.config.ts` at build time.
      pwaAssets: { config: true, overrideManifestIcons: true },
      manifest: {
        name: 'Resume Builder',
        short_name: 'Resumes',
        description:
          'Build resumes with a live PDF preview. Everything stays in your browser.',
        theme_color: '#4338CA',
        background_color: '#ffffff',
        display: 'standalone',
      },
      workbox: {
        // The main chunk carries react-pdf and pdf.js and is well over
        // Workbox's 2 MiB default; without this it would silently be left out
        // of the precache and the app wouldn't start offline.
        maximumFileSizeToCacheInBytes: 8 * 1024 * 1024,
        // No `webmanifest` here: the plugin adds the manifest itself, and a
        // second entry with a different revision fails the install.
        globPatterns: ['**/*.{js,mjs,css,html,svg,png,ico}'],
        // A fresh install has no older worker whose pages could be mid-edit,
        // so it may take control at once — that's what lets the font warm-up
        // run on the very first visit. Updates still wait for the prompt.
        clientsClaim: true,
        cleanupOutdatedCaches: true,
        runtimeCaching: [
          // Fonts the PDF templates load from Google Fonts / the google/fonts
          // repo. Cached on first use, and `utils/offline-fonts.ts` warms every
          // registered font up front, so any template renders offline. The
          // matcher is serialized into sw.js on its own, so it can't refer to
          // anything else in this file — keep the hosts inline.
          {
            urlPattern: ({ url }) =>
              url.hostname === 'raw.githubusercontent.com' ||
              url.hostname === 'fonts.gstatic.com',
            handler: 'CacheFirst',
            options: {
              cacheName: 'pdf-fonts',
              cacheableResponse: { statuses: [0, 200] },
              expiration: {
                maxEntries: 60,
                maxAgeSeconds: 60 * 60 * 24 * 365,
              },
            },
          },
        ],
      },
    }),
  ],
  // Served from the root of a custom domain, set by `public/CNAME`.
  base: '/',
  server: {
    host: true,
    allowedHosts: true,
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
