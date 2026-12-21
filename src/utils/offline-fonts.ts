import { Font } from '@react-pdf/renderer';

// Importing the registry evaluates every template module, and with it each
// template's `Font.register` calls — so the list below covers all templates,
// not just the ones the user has opened.
import '../templates';

/**
 * Every remote font URL registered with react-pdf. Built-in families
 * (Helvetica, Times, Courier) have no URL and are skipped.
 */
export const registeredFontUrls = (): string[] =>
  Object.values(Font.getRegisteredFonts())
    .flatMap((family) => family.sources.map((source) => source.src))
    .filter((src) => /^https?:\/\//.test(src));

/**
 * Fetches every template font once so the service worker's `pdf-fonts` cache
 * holds them all. Without this, a template the user never opened while online
 * would fail to render offline. The worker serves these cache-first, so on a
 * later visit this costs no network at all.
 *
 * Runs only once a service worker controls the page — before that, the
 * fetches would go straight to the network and cache nothing. Failures are
 * ignored: this is best-effort, and the font is fetched again on demand.
 */
export const warmFontCache = (): void => {
  if (!('serviceWorker' in navigator)) return;

  const warm = () => {
    for (const url of registeredFontUrls()) {
      fetch(url).catch(() => undefined);
    }
  };

  if (navigator.serviceWorker.controller) {
    warm();
  } else {
    navigator.serviceWorker.addEventListener('controllerchange', warm, {
      once: true,
    });
  }
};
