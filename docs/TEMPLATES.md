# Creating a template

Templates live in `src/templates/defs/*.ts`. Every file exports `templates: TemplateDef[]`; the registry loads all
files automatically (`import.meta.glob`), so adding a file is enough. Ids must be unique (the registry throws).

```ts
import { C } from '../../brand/tokens';
import { bg, pattern } from '../../core/kit';
import { labelLayers, stack, subtitleLayer, titleLayer, compact } from '../helpers';
import type { TemplateDef } from '../types';

export const templates: TemplateDef[] = [
  {
    id: 'my-template',
    name: 'My Template',
    category: 'Technology',
    collections: ['devfoundy'],
    description: 'One sentence a designer would use to choose it.',
    tags: ['grid', 'dark'],
    accents: [C.orange, C.blueLight, C.orangeSoft], // cycled by variations
    defaultLogo: 'top-left',
    sample: 'How Binary Works',
    compose: (ctx) => {
      const { w, h } = ctx;
      const st = stack(ctx, ctx.avoidLogo(ctx.content));
      return {
        tone: 'dark',
        layers: compact([
          bg('bg', w, h, ctx.background ?? C.night),
          pattern('grid', { x: 0, y: 0, w, h }, 'grid', [C.blueLight], ctx.seed, { cell: w / 24 }, { opacity: 0.2 }),
          ...labelLayers(ctx, st.title.x, st.labelY, ctx.label || 'Explained'),
          titleLayer(ctx, st.title, { max: 0.15, min: 0.04, mode: 'color', emphColor: ctx.accent }),
          subtitleLayer(ctx, st.sub),
        ]),
      };
    },
  },
];
```

## Rules

1. **Pure and deterministic.** Use `ctx.rng` / `ctx.seed` for randomness, never `Math.random()`.
2. **Recompose per aspect.** Branch on `ctx.lc` (`landscape`, `square`, `portrait`, `tall`) and lay out from
   `ctx.content` (already inside safe margins; 9:16 reserves Shorts/Reels UI bands).
3. **Never place text over the logo.** Pass text regions through `ctx.avoidLogo(box)`. Do not create logo layers;
   the engine adds and protects the logo.
4. **Use the title engine.** Create the title with `titleLayer()` (role `title`, id `title`) so keyword emphasis,
   fitting, manual overrides and validation work. Sizes are fractions of the shorter canvas side.
5. **Support variations.** `ctx.alt` = alternative hierarchy/layout, `ctx.fontAlt` = alternative typography,
   `ctx.accent` changes per variant. All four variations must differ visibly from the base.
6. **Respect overrides.** Use `ctx.background` as the base fill when set, and `ctx.font` is applied by
   `titleLayer()` automatically.
7. **Stable layer ids and names.** Ids are used to store user overrides; names are shown in the Layers panel.
8. **Original artwork only.** Build visuals from shapes and the procedural pattern library
   (`src/render/patterns`). No third-party logos or copied artwork.

## Checking a template

```bash
npm test                                  # all templates × formats × variants × QA titles, logo + overflow checks
npm run qa -- --url http://localhost:5173 --ids my-template --formats yt,ig-square,ig-portrait,story --variants 0,1,2,3,4
```

The unit suite also fails if two templates produce the same structural layer signature.
