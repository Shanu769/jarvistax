# Jarvis Global Advisory

Source code for the Jarvis Tax website published at `jarvistax.vercel.app`.

## Included

- Individual, business, foreign-account/FBAR and Indian tax service pages
- Individual, business and bookkeeping pricing pages
- Resources hub and official Refund & Payment Center
- Library of searchable tax guides (generated from the catalog and standalone articles)
- About and contact pages
- Vercel inquiry API and responsive website interface

## Local development

```bash
npm install
npm run dev
```

The local development server uses port `4173` by default.

## Build

```bash
npm run build
npm run validate
```

The Vercel deployment uses `scripts/build-pages.mjs` and publishes the generated `ui` directory. Generated HTML pages, the sitemap and robots file are rebuilt from the source content during deployment.

## Important source locations

- `content/` — services, pricing, settings and the page template
- `scripts/build-pages.mjs` — page and blog generator
- `ui/app.js` — browser interactions and inquiry form behavior
- `ui/design.css` — Jarvis visual system and responsive styles
- `api/consultations.js` — contact inquiry endpoint
