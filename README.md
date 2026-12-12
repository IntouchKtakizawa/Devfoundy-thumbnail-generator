# DevFoundy Thumbnail Studio

A browser-based studio for producing on-brand DevFoundy thumbnails and covers. Pick a template, type a title, press
**Generate**: the deterministic layout engine composes a finished thumbnail with the protected DevFoundy logo, smart
keyword emphasis, safe margins and four alternative variations. Everything runs client-side: no backend, no account,
no paid AI APIs. Projects are stored in the browser (IndexedDB).

## Features

- **40 templates** in five categories (Technology, Educational, Cinematic, Developer, Marketing), each recomposing
  for 16:9, 1:1, 4:5, 9:16 and custom sizes. Gallery with live previews, search, category/collection filters,
  favourites and recents.
- **Smart title engine**: keyword selection (with manual override), optimal line breaking, binary-search font fitting,
  emphasis styles (colour, serif, box, underline, outline, scale), overflow protection, logo-collision avoidance.
- **Protected logo**: the official mark is always present, opaque, on top and inside the canvas, at approved corners
  and sizes only. Wordmark colour and backing plate are chosen from a contrast sample of the pixels underneath.
  Export is blocked if the logo fails to load or fails validation; the exported pixels are checked for the mark.
- **Editor**: canvas with move/resize/rotate, snapping guides, safe-area overlay, zoom, fullscreen feed preview,
  layers (reorder, lock, hide, duplicate, delete), text/colour/gradient/shadow/blur/blend controls, image uploads,
  a procedural asset library (grids, circuits, binary, meshes, code, particles, halftone, spotlights…), undo/redo
  and keyboard shortcuts.
- **Variations**: five compositions per title (hierarchy, keyword, typography, accent, background); bulk export.
- **Export**: PNG, JPEG, WebP and project JSON; quality, 1×/2× resolution, real size estimate, YouTube 2 MB guard,
  automatic filenames (`devfoundy-why-bugs-are-called-bugs-1280x720.png`), export history, ZIP for bulk exports.
- **Batch generation**: paste up to 100 titles, pick a template or rotate through a collection, review/regenerate,
  export selected or all as a ZIP.
- **Projects**: autosave, recovery, rename, duplicate, delete, import/export.
- **Brand kit** view, dark and light UI themes.

## Requirements

- Node.js 20.19+ (22 LTS recommended) and npm.
- A Chromium-based browser for development. Playwright tests use the locally installed Google Chrome
  (`PW_CHANNEL=chromium` uses Playwright's bundled Chromium after `npx playwright install chromium`).

## Commands

```bash
npm install
npm run dev          # http://localhost:5173
npm run typecheck    # tsc -b
npm run lint         # oxlint
npm test             # Vitest unit tests (engine, templates, logo rules, store, persistence, batch)
npm run test:e2e     # Playwright end-to-end tests (starts its own dev server on :5217)
npm run build        # type-check + production bundle in dist/
npm run preview      # serve dist/ locally
npm run qa -- --url http://localhost:5173 --category Cinematic --out out/qa/cinematic.png
```

`npm run qa` renders a contact sheet of templates × formats × titles × variations through `qa.html` (dev only) and
lists any validation issue. Options: `--category`, `--ids`, `--formats yt,yt-hd,ig-square,ig-portrait,story`,
`--titles "A|B"`, `--variants 0,1,2,3,4`, `--subtitle`, `--w`.

## Deploying to Cloudflare

The build output is static. `wrangler.jsonc` configures Workers static assets with SPA fallback:

```bash
npm run build
npx wrangler deploy
```

Cloudflare Pages works too: build command `npm run build`, output directory `dist`. `public/_headers` sets cache and
security headers.

## Documentation

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): data model, rendering pipeline, persistence, performance.
- [docs/TEMPLATES.md](docs/TEMPLATES.md): how to create a template.
- [docs/BRAND.md](docs/BRAND.md): brand assets, logo rules and where they come from.
- [docs/LICENSING.md](docs/LICENSING.md): third-party assets and fonts.
- [CHANGELOG.md](CHANGELOG.md)

## Licence

MIT for the code (see `LICENSE`). The DevFoundy name, mark and brand assets are not covered by the MIT licence; see
[docs/BRAND.md](docs/BRAND.md).
