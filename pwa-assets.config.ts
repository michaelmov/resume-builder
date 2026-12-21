import {
  defineConfig,
  minimal2023Preset,
} from '@vite-pwa/assets-generator/config';

// Generates the PWA icons (and the matching manifest/head entries) from the
// favicon at build time — nothing generated is checked in. The maskable icon
// gets a solid background in the favicon's own indigo so its rounded square
// doesn't sit inside a white ring when Android crops it to a circle.
export default defineConfig({
  headLinkOptions: { preset: '2023' },
  preset: {
    ...minimal2023Preset,
    maskable: {
      ...minimal2023Preset.maskable,
      resizeOptions: { background: '#4338CA' },
    },
    apple: {
      ...minimal2023Preset.apple,
      resizeOptions: { background: '#4338CA' },
    },
  },
  images: ['public/favicon.svg'],
});
