# Offline / PWA

The app is an installable PWA that works with no network after one online
visit. `vite-plugin-pwa` (configured in `vite.config.ts`) generates a Workbox
service worker and the web manifest at build time. Nothing PWA-related runs in
`npm run dev`: test it with `npm run build && npm run preview`.

## What makes it work offline

- **Precache.** Every built asset — the JS, CSS, `index.html`, icons — is
  precached on install. The main chunk carries react-pdf and pdf.js and is over
  3 MB, which is past Workbox's 2 MiB default, so
  `maximumFileSizeToCacheInBytes` is raised. If that limit is ever lowered, the
  build only warns, and the app stops starting offline.
- **The pdf.js worker is bundled** (`utils/pdf-worker.ts` imports it with
  `?url`), not loaded from a CDN, so it is a precached asset like any other.
- **Template fonts are runtime-cached.** Templates register fonts by URL from
  `fonts.gstatic.com` and `raw.githubusercontent.com`. A `CacheFirst` route
  stores them in the `pdf-fonts` cache. Caching on first use alone would leave
  out every template the user never opened while online, so
  `utils/offline-fonts.ts` fetches every URL from `Font.getRegisteredFonts()`
  once the service worker controls the page. A font added to any template is
  picked up automatically. A **new font host** also needs adding to the route
  matcher in `vite.config.ts`. Keep the hosts inline there: Workbox serializes
  the matcher function into `sw.js` on its own, so a constant it refers to is
  `undefined` in the worker.
- **Data** already lives in IndexedDB (see [storage.md](storage.md)), so
  there is nothing to sync.

Routing needs no navigation fallback beyond the default, because the app uses a
`HashRouter`: every route is `index.html`.

## Updates

`registerType: 'prompt'`. A new version waits until the user clicks **Reload**
in `components/UpdatePrompt.tsx`. It never reloads by itself, because a reload
that lands while an edit is waiting on its auto-save debounce would drop the
edit. Clicking the button blurs the focused field, which flushes the pending
edit (see [editor-state.md](editor-state.md)). `clientsClaim` is on, so a
_first_ install takes control at once (there is no older page to disrupt).
That is what lets the font warm-up run on the very first visit.

## Icons

Generated from `public/favicon.svg` by `pwa-assets.config.ts` during the build,
along with the manifest's `icons` and the favicon/apple-touch/theme-color head
tags. No generated icon is checked in. To change the icon, change the SVG.
