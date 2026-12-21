# Developer Resume Builder

A free and open source resume builder made for developers. Fill in a form on the
left, watch a real PDF render on the right, and export when it looks right.

Data is stored in your browser, in IndexedDB — there is no backend. Resumes
follow the [JSON Resume](https://jsonresume.org/) schema, so they can be
imported and exported as standard JSON.

**[Demo →](https://michaelmov.github.io/resume-builder/)**

![The editor panel on the left and the live PDF preview on the right](docs/screenshot.png)

## Features

- Live PDF preview
- Multiple templates, accent colors, and page-margin presets
- Every JSON Resume section — add, reorder, and rename
- Auto-save, no Save button
- Export as PDF, JSON Resume, or ATS-friendly plain text
- Import any JSON Resume file
- Works offline, and installs as an app (PWA)

## Local development

Node `20.19.0` is pinned in `.nvmrc`.

```bash
npm install
npm run dev        # Vite dev server, opens a browser
```

Other useful scripts:

```bash
npm run build      # tsc typecheck + production build → dist/
npm run preview    # serve the production build locally
npm run lint       # ESLint (lint:fix to autofix)
npm run format     # Prettier
npm run test       # Vitest
npm run deploy     # build + publish dist/ to GitHub Pages
```

A pre-commit hook runs `npm run lint && npm test`, and CI runs both on every
push and pull request.

## Built with

React 18 · TypeScript · Vite · Chakra UI v3 · RxDB · react-hook-form ·
`@react-pdf/renderer` · `@dnd-kit` · zod · Vitest

Contributions are welcome — open an issue or a pull request.
[`docs/architecture/`](docs/architecture/README.md) explains how the pieces fit
together and why they're shaped the way they are.

## License

Copyright © 2022–2026 Michael Movsesov.

Licensed under the [GNU Affero General Public License v3.0](LICENSE) — you may
use, study, modify, and redistribute this software, and you are free to run your
own instance of it. If you distribute a modified version, or run one where
others can use it over a network, you must release your source under the same
license.

A commercial license is available for anyone who wants to build on this without
those obligations — open an issue or email
[michael.movsesov@gmail.com](mailto:michael.movsesov@gmail.com).
