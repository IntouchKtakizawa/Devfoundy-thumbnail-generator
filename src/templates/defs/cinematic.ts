import { C } from '../../brand/tokens';
import { bg, ellipse, pattern, rect, linear, radial } from '../../core/kit';
import { rgba } from '../../core/util';
import { compact, labelLayers, stack, subtitleLayer, titleLayer } from '../helpers';
import type { TemplateDef } from '../types';

/** 17. The Future Is Built — the DevFoundy hero look: night stage, giant mark glow, grotesk + italic serif accent. */
const futureIsBuilt: TemplateDef = {
  id: 'the-future-is-built',
  name: 'The Future Is Built',
  category: 'Cinematic',
  collections: ['devfoundy'],
  description: 'Night stage, glowing brand asterisk and the house grotesk + italic serif accent hierarchy.',
  tags: ['hero', 'brand', 'cinematic', 'serif', 'dark'],
  accents: [C.blueLight, C.orange, C.orangeSoft],
  defaultLogo: 'top-left',
  sample: 'The Future Is Built',
  sampleSubtitle: 'Ideas deserve to become reality.',
  compose(ctx) {
    const { w, h, lc } = ctx;
    const s = Math.min(w, h);
    const land = lc === 'landscape';
    const markSize = land ? h * 1.05 : s * 0.95;
    const mx = land ? w - markSize * (ctx.alt ? 0.62 : 0.5) : (w - markSize) / 2;
    const my = land ? (h - markSize) / 2 : lc === 'tall' ? h * 0.52 : h - markSize * 0.72;
    const textRegion = land
      ? { x: ctx.content.x, y: ctx.content.y + s * 0.06, w: w * 0.58, h: ctx.content.h - s * 0.06 }
      : { x: ctx.content.x, y: ctx.content.y + s * 0.08, w: ctx.content.w, h: (lc === 'tall' ? h * 0.36 : h * 0.44) };
    const st = stack(ctx, textRegion);
    return {
      tone: 'dark',
      layers: compact([
        bg('bg', w, h, ctx.background ?? linear(160, C.night, '#100f1c', C.indigoDeep)),
        pattern('grid', { x: 0, y: 0, w, h }, 'grid', [rgba(C.indigo, 0.08)], ctx.seed, { cell: Math.round(s / 12), fade: 'radial' }, { name: 'Grid' }),
        ellipse('glow', { x: mx - markSize * 0.35, y: my - markSize * 0.35, w: markSize * 1.7, h: markSize * 1.7 }, radial(0.5, 0.5, 0.5, rgba(C.orange, 0.42), rgba(C.orange, 0)), { name: 'Glow' }),
        pattern('mark', { x: mx, y: my, w: markSize, h: markSize }, 'asterisk', [C.orange], 1, { spin: ctx.alt ? 22.5 : 0 }, { name: 'Brand asterisk', shadow: { color: rgba(C.orange, 0.6), blur: s * 0.08, x: 0, y: 0 } }),
        pattern('particles', { x: 0, y: 0, w, h }, 'particles', [C.cream, C.blueLight], ctx.seed, { count: Math.round((w * h) / 9000), size: s * 0.003 }, { name: 'Particles', opacity: 0.6 }),
        rect('shade', { x: 0, y: 0, w: land ? w * 0.7 : w, h }, land ? linear(90, rgba(C.night, 0.85), rgba(C.night, 0)) : linear(180, rgba(C.night, 0.75), rgba(C.night, 0)), { name: 'Shade' }),
        ...labelLayers(ctx, st.title.x, st.labelY, 'DevFoundy Originals'),
        titleLayer(ctx, st.title, {
          mode: ctx.fontAlt ? 'color' : 'serif',
          emphColor: ctx.fontAlt ? C.orange : ctx.accent,
          emphWeight: ctx.fontAlt ? 800 : 500,
          max: land ? 0.2 : 0.17,
          isolate: ctx.alt,
          emphScale: ctx.alt ? 1.18 : 1,
        }),
        subtitleLayer(ctx, st.sub),
      ]),
    };
  },
};

export const templates: TemplateDef[] = [futureIsBuilt];
