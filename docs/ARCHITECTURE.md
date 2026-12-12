# Architecture

## One document, one renderer

```
ProjectDoc ──composeScene()──▶ Scene { w, h, layers[] } ──drawScene()──▶ Canvas 2D
   │                                                       ├─ editor (Konva Shape → drawLayer)
   ├ format                                                ├─ gallery / variation previews
   ├ source  (template, title, subtitle, label, keywords,  ├─ batch cards
   │          seed, variant, accent, background, font,     └─ export (PNG/JPEG/WebP)
   │          logo position/variant/size)
   ├ overrides   per template-layer patches (incl. deleted)
   ├ userLayers  shapes, text, images, patterns the user added
   └ order       explicit z-order when the user reordered
```

- `src/engine/compose.ts` builds a `TemplateContext` (format, safe area, keyword indices, variant knobs, seeded RNG,
  logo clear box) and calls the template's pure `compose()` function. Template overrides and user layers are applied
  on top; the logo is generated last and forced to the top by `enforceLogo()`.
- `src/render/draw.ts` is the only renderer. The editor uses Konva purely for interaction (drag, transform, snapping
  guides); each Konva `Shape` calls `drawLayer()` so the editor, previews and exports are pixel-identical.
- Because the source is kept separate from overrides, **Regenerate**, **Variations**, **Change template** and
  **format switching** recompose from the source without losing the title, and user edits survive where they make
  sense (overrides by layer id, user layers scaled to the new format).

## Title engine (`src/engine/title.ts`)

1. Tokenise; score words (technical lexicon, acronyms, numbers, length, position; stop words and `-ed` verbs
   penalised; repeated words boosted).
2. Build keyword candidates (phrase extension to adjacent strong words, acronym + noun compounds such as
   "QR Codes", repeated-word sets, last-word punchline). Variants pick different candidates; manual chips override.
3. Fit: binary search on font size; each probe runs a dynamic-programming line breaker (squared slack, widow and
   stranded-stop-word penalties, optional emphasis isolation, max lines, box height). Widths are measured once at
   100 px and scaled linearly. If nothing fits at the template minimum, the engine shrinks further rather than
   overflow, and reports `overflow` for validation.
4. Results are cached by request; caches are flushed when web fonts finish loading.

## Logo protection (`src/engine/logo.ts`, `src/store/studio.ts`, `src/engine/validate.ts`)

- The reducer rejects deleting, hiding, fading, recolouring, rotating, duplicating or reordering the logo.
  Dragging snaps to the nearest approved corner; resizing maps to a clamped size ratio (aspect ratio fixed).
- `enforceLogo()` guarantees exactly one logo, visible, opaque, unrotated, in bounds and top-most.
- Contrast: the scene minus the logo is rendered to a small canvas and the area under the logo sampled. The wordmark
  is cream or ink by contrast ratio; a dark plate is added when the orange tile would not stand out, the background
  is busy, or the wordmark contrast is below 3.5:1. The orange tile itself is never recoloured.
- Export: fonts and the official mark are loaded first (`ExportBlockedError` if the mark fails), the scene is
  validated (errors block), rendered, and the output pixels inside the logo box are checked for the brand orange.

## Persistence (`src/lib/db.ts`)

IndexedDB via `idb`: `projects` (by `updatedAt`), `history` (export log, capped), `kv` (settings, favourites,
recents, last autosave id). Autosave is debounced (700 ms) and stores a small JPEG thumbnail with each project.

## State (`src/store/studio.ts`)

Zustand store. Every document change goes through `commit()`, which records undo history (80 steps) and coalesces
rapid edits of the same control (typing, slider drags) within 1.2 s into one step.

## Performance

- Gallery and variation previews render lazily (IntersectionObserver) through a frame-budgeted queue.
- Text measurement and layouts are memoised; pattern rendering is deterministic per seed.
- Batch generation yields to the main thread between items and can be cancelled.
- Konva and React are split into separate chunks.

## Testing

- `tests/unit`: Vitest + happy-dom + fake-indexeddb. A deterministic glyph-width model replaces canvas measurement,
  so every template × format × variant × QA title is composed and validated in Node.
- `tests/e2e`: Playwright against a real dev server: generation, undo/redo, logo protection, PNG export with logo
  pixel check, export blocking when the mark fails to load, aspect switching, persistence across reload, batch ZIP.
- `qa.html` + `scripts/contact-sheet.mjs`: visual contact sheets for human review.
