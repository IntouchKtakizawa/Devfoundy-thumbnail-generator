import { C } from '../../brand/tokens';
import { bg, ellipse, line, linear, pattern, poly, radial, rect, text } from '../../core/kit';
import type { Layer, TextLayer } from '../../core/types';
import { isDark, mix, rgba } from '../../core/util';
import type { Box } from '../../engine/title';
import { compact, fit, inset, labelLayers, stack, subtitleLayer, titleLayer } from '../helpers';
import type { TemplateContext, TemplateDef } from '../types';

/* ------------------------------------------------------------------ shared bits */

/** Is the effective background dark? Honours a user background override. */
function darkBg(ctx: TemplateContext, base: boolean): boolean {
  const b = ctx.background;
  if (b && /^#[0-9a-f]{3,8}$/i.test(b)) return isDark(b);
  return base;
}

/** Keep the accent readable on the current background tone. */
function readable(accent: string, dark: boolean): string {
  if (dark && (accent === C.blue || accent === C.band || accent === C.ink)) return C.blueLight;
  if (!dark && (accent === C.blueLight || accent === C.cream || accent === C.orangeSoft || accent === C.indigo)) return C.blue;
  return accent;
}

const hits = (a: Box, b: Box) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

/** Decorative glyph text: dropped (not squeezed) when it would sit under the logo. */
function glyph(ctx: TemplateContext, id: string, box: Box, value: string, o: Partial<TextLayer> = {}): TextLayer | null {
  if (hits(box, ctx.logo)) return null;
  const bw = Math.min(box.w, ctx.w);
  const bh = Math.min(box.h, ctx.h);
  box = { x: Math.max(0, Math.min(box.x, ctx.w - bw)), y: Math.max(0, Math.min(box.y, ctx.h - bh)), w: bw, h: bh };
  const size = o.maxSize ?? Math.round(box.h * 0.8);
  return text(id, box, value, {
    name: o.name ?? 'Glyph',
    role: 'decor',
    font: 'serif',
    weight: 500,
    align: 'center',
    valign: 'middle',
    maxLines: 1,
    lineHeight: 1,
    tracking: 0,
    maxSize: size,
    minSize: Math.round(size * 0.3),
    ...o,
  });
}

/** Approximate width of the mono label (star + tracked uppercase) for pills and rules. */
function labelWidth(ctx: TemplateContext, fallback: string, sizeRatio = 0.026) {
  const s = Math.min(ctx.w, ctx.h);
  const size = s * sizeRatio;
  const n = (ctx.label || fallback).length;
  return size * 1.6 + n * size * 0.84;
}

/* ------------------------------------------------------------------ 9. Clean Educational */

const cleanEducational: TemplateDef = {
  id: 'clean-educational',
  name: 'Clean Educational',
  category: 'Educational',
  collections: ['educational', 'academy'],
  description: 'Paper stage, large ink headline with an italic serif keyword, a thin orange rule and a small diagram card.',
  tags: ['light', 'paper', 'diagram', 'serif', 'clean'],
  accents: [C.blue, C.orange, C.band],
  defaultLogo: 'top-left',
  sample: 'How Binary Works',
  sampleSubtitle: 'From switches to numbers, step by step.',
  compose(ctx) {
    const { w, h, lc, content: c } = ctx;
    const s = Math.min(w, h);
    const dark = darkBg(ctx, false);
    const ink = dark ? C.cream : C.ink;
    const kw = readable(ctx.accent, dark);
    const land = lc === 'landscape';
    const artStart = ctx.alt;

    let textR: Box;
    let artR: Box;
    if (land) {
      const tw = c.w * 0.57;
      const gap = c.w * 0.05;
      const aw = c.w - tw - gap;
      textR = { x: artStart ? c.x + aw + gap : c.x, y: c.y + c.h * 0.1, w: tw, h: c.h * 0.84 };
      artR = { x: artStart ? c.x : c.x + tw + gap, y: c.y + c.h * 0.12, w: aw, h: c.h * 0.76 };
    } else if (lc === 'tall') {
      textR = { x: c.x, y: c.y, w: c.w, h: c.h * 0.46 };
      artR = { x: c.x, y: c.y + c.h * 0.52, w: c.w, h: c.h * 0.48 };
    } else {
      const th = lc === 'square' ? 0.6 : 0.58;
      textR = { x: c.x, y: c.y + c.h * 0.02, w: c.w * (lc === 'square' ? 0.94 : 1), h: c.h * th };
      const aw = c.w * (lc === 'square' ? 0.62 : 0.72);
      artR = { x: artStart ? c.x : c.x + c.w - aw, y: c.y + c.h * (th + 0.06), w: aw, h: c.h * (0.94 - th) };
    }
    const region = ctx.avoidLogo(textR);
    const ruleH = Math.max(2, s * 0.007);
    const st = stack(ctx, { x: region.x, y: region.y + s * 0.04, w: region.w, h: region.h - s * 0.04 });
    let card = fit(artR, land ? 0.95 : 1.55);
    if (hits(card, ctx.logo)) card = fit(ctx.avoidLogo(artR), land ? 0.95 : 1.55);
    const pad = s * 0.035;

    return {
      tone: dark ? 'dark' : 'light',
      layers: compact<Layer>([
        bg('bg', w, h, ctx.background ?? linear(170, C.paper, C.surface)),
        pattern('dots', { x: card.x - s * 0.06, y: card.y - s * 0.06, w: card.w + s * 0.12, h: card.h + s * 0.12 }, 'dots', [rgba(dark ? C.cream : C.blue, 0.22)], ctx.seed, { step: Math.round(s / 40), r: s * 0.0022, fade: 'radial' }, { name: 'Dot grid' }),
        rect('card', card, dark ? rgba(C.cream, 0.06) : C.surface, { name: 'Diagram card', radius: s * 0.025, stroke: { color: dark ? rgba(C.cream, 0.18) : C.line, width: Math.max(1, s * 0.0025) }, shadow: { color: rgba(C.ink, dark ? 0.4 : 0.1), blur: s * 0.04, x: 0, y: s * 0.012 } }),
        rect('card-tab', { x: card.x + pad, y: card.y - s * 0.012, w: s * 0.08, h: s * 0.024 }, C.orange, { name: 'Card tab', radius: s * 0.012 }),
        pattern('diagram', inset(card, pad, pad * 1.2), 'diagram', [C.orange, dark ? C.blueLight : C.blue], ctx.seed, { cols: land || lc === 'tall' ? 3 : 4, rows: 3, line: Math.max(1.5, s * 0.004), dashed: !ctx.fontAlt, nodeFill: rgba(dark ? C.cream : C.blue, 0.06) }, { name: 'Diagram' }),
        pattern('spark', { x: card.x + card.w - s * 0.045, y: card.y + card.h - s * 0.045, w: s * 0.09, h: s * 0.09 }, 'asterisk', [C.orange], 1, { spin: 12 }, { name: 'Spark' }),
        rect('rule', { x: region.x, y: region.y, w: s * 0.11, h: ruleH }, C.orange, { name: 'Orange rule' }),
        ...labelLayers(ctx, st.title.x, st.labelY, 'Lesson', { color: dark ? C.cream : C.inkSoft, star: C.orange }),
        titleLayer(ctx, st.title, {
          color: ink,
          font: ctx.fontAlt ? 'grotesk' : 'sans',
          weight: ctx.fontAlt ? 700 : 800,
          mode: 'serif',
          emphColor: kw,
          emphWeight: 500,
          max: land ? 0.2 : lc === 'tall' ? 0.2 : 0.16,
          isolate: ctx.alt,
          valign: land ? 'middle' : 'top',
        }),
        subtitleLayer(ctx, st.sub, { color: dark ? C.cream : C.inkSoft }),
      ]),
    };
  },
};

/* ------------------------------------------------------------------ 10. Computer Science Explained */

const csExplained: TemplateDef = {
  id: 'computer-science-explained',
  name: 'Computer Science Explained',
  category: 'Educational',
  collections: ['educational', 'devfoundy'],
  description: 'Brand-blue band with isometric 3D bars, one orange bar and a cream headline with a serif keyword.',
  tags: ['blue', 'iso', '3d', 'explainer', 'brand'],
  accents: [C.blueLight, C.orangeSoft, C.cream],
  defaultLogo: 'top-left',
  sample: 'How Compilers Work',
  sampleSubtitle: 'From source code to machine instructions.',
  compose(ctx) {
    const { w, h, lc, content: c } = ctx;
    const s = Math.min(w, h);
    const dark = darkBg(ctx, true);
    const ink = dark ? C.cream : C.ink;
    const kw = readable(ctx.accent, dark);
    const land = lc === 'landscape';
    const artStart = ctx.alt;

    let textR: Box;
    let iso: Box;
    if (land) {
      const tw = c.w * 0.54;
      textR = { x: artStart ? c.x + c.w - tw : c.x, y: c.y, w: tw, h: c.h };
      const iw = w * 0.46;
      iso = { x: artStart ? w * 0.02 : w - iw - w * 0.02, y: h * 0.2, w: iw, h: h * 0.8 };
    } else if (lc === 'tall') {
      textR = { x: c.x, y: c.y, w: c.w, h: c.h * 0.5 };
      iso = { x: w * 0.06, y: c.y + c.h * 0.54, w: w * 0.88, h: c.h * 0.48 };
    } else {
      const th = lc === 'square' ? 0.54 : 0.52;
      textR = { x: c.x, y: c.y, w: c.w, h: c.h * th };
      iso = { x: w * 0.08, y: c.y + c.h * (th + 0.04), w: w * 0.84, h: h - (c.y + c.h * (th + 0.04)) };
    }
    const region = ctx.avoidLogo(textR);
    const st = stack(ctx, { x: region.x, y: region.y + s * 0.012, w: region.w, h: region.h - s * 0.012 });
    const lw = labelWidth(ctx, 'Explained');
    const lsize = s * 0.026;
    const barFill = mix(C.blueLight, C.blue, 0.28);
    const baseY = iso.y + iso.h - (iso.w / (6 * 1.35 + 1)) * 0.5 * 1.2;

    return {
      tone: dark ? 'dark' : 'light',
      layers: compact<Layer>([
        bg('bg', w, h, ctx.background ?? linear(165, C.blue, C.band)),
        pattern('dots', { x: 0, y: 0, w, h }, 'dots', [rgba(dark ? C.cream : C.blue, 0.13)], ctx.seed, { step: Math.round(s / 26), r: s * 0.0022, fade: artStart ? 'left' : 'right' }, { name: 'Dot grid' }),
        ellipse('glow', { x: iso.x - iso.w * 0.1, y: iso.y - iso.h * 0.1, w: iso.w * 1.2, h: iso.h * 1.1 }, radial(0.5, 0.55, 0.5, rgba(C.indigo, 0.45), rgba(C.indigo, 0)), { name: 'Glow' }),
        pattern('mark', { x: artStart ? w - s * 0.34 : -s * 0.12, y: h - s * 0.3, w: s * 0.46, h: s * 0.46 }, 'asterisk', [rgba(C.cream, 0.08)], 1, { outline: true, line: Math.max(1.5, s * 0.003), spin: 10 }, { name: 'Mark outline' }),
        line('baseline', { x: iso.x - s * 0.02, y: baseY, w: iso.w + s * 0.04, h: 1 }, [0, 0, 1, 0], rgba(C.cream, 0.28), Math.max(1, s * 0.0025), { name: 'Baseline' }),
        pattern('iso', iso, 'iso', [C.orange, barFill], ctx.seed, { bars: 6, highlight: ctx.alt ? 2 : 4, shape: ctx.fontAlt ? 'random' : 'rise' }, { name: '3D bars', shadow: { color: rgba(C.night, 0.35), blur: s * 0.03, x: 0, y: s * 0.01 } }),
        rect('label-pill', { x: st.title.x - lsize * 0.7, y: st.labelY - lsize * 0.35, w: lw + lsize * 1.2, h: lsize * 2.2 }, rgba(C.night, 0.22), { name: 'Label pill', radius: lsize * 1.1, stroke: { color: rgba(C.cream, 0.28), width: Math.max(1, s * 0.002) } }),
        ...labelLayers(ctx, st.title.x, st.labelY, 'Explained', { color: ink, star: C.orange }),
        titleLayer(ctx, { ...st.title, y: st.title.y + s * 0.02, h: st.title.h - s * 0.02 }, {
          color: ink,
          font: ctx.fontAlt ? 'grotesk' : 'sans',
          mode: ctx.fontAlt ? 'color' : 'serif',
          emphColor: ctx.fontAlt ? C.orangeSoft : kw,
          emphWeight: ctx.fontAlt ? 800 : 500,
          max: land ? 0.21 : lc === 'tall' ? 0.2 : 0.17,
          isolate: ctx.alt,
          emphScale: ctx.alt ? 1.12 : 1,
          shadow: { color: rgba(C.night, 0.3), blur: s * 0.02, x: 0, y: s * 0.004 },
        }),
        subtitleLayer(ctx, st.sub, { color: ink }),
      ]),
    };
  },
};

/* ------------------------------------------------------------------ 11. Did You Know? */

const didYouKnow: TemplateDef = {
  id: 'did-you-know',
  name: 'Did You Know?',
  category: 'Educational',
  collections: ['educational', 'academy'],
  description: 'A big orange "Did you know?" speech bubble sticker over warm paper, with the headline underneath.',
  tags: ['light', 'playful', 'fact', 'bubble', 'trivia'],
  accents: [C.blue, C.orange, C.band],
  defaultLogo: 'top-right',
  sample: 'Why Bugs Are Called Bugs',
  sampleSubtitle: 'The real story behind a famous word.',
  compose(ctx) {
    const { w, h, lc, content: c } = ctx;
    const s = Math.min(w, h);
    const dark = darkBg(ctx, false);
    const ink = dark ? C.cream : C.ink;
    const kw = readable(ctx.accent, dark);
    const land = lc === 'landscape';
    const bubbleFill = ctx.fontAlt ? C.blue : C.orange;
    const tall = lc === 'tall';

    // speech bubble geometry
    let bub: Box;
    let textR: Box;
    let tailRight = false;
    if (land && ctx.alt) {
      // bubble left column, title right
      bub = { x: c.x, y: c.y + c.h * 0.18, w: c.w * 0.38, h: c.h * 0.46 };
      textR = { x: c.x + c.w * 0.45, y: c.y, w: c.w * 0.55, h: c.h };
      tailRight = true;
    } else if (land) {
      bub = { x: c.x, y: c.y, w: c.w * 0.46, h: c.h * 0.36 };
      textR = { x: c.x, y: c.y + c.h * 0.44, w: c.w * 0.86, h: c.h * 0.56 };
    } else if (tall) {
      bub = { x: c.x, y: c.y + c.h * 0.02, w: c.w * 0.92, h: c.h * 0.24 };
      textR = { x: c.x, y: c.y + c.h * 0.34, w: c.w, h: c.h * 0.6 };
    } else {
      const bh = lc === 'square' ? 0.3 : 0.27;
      bub = { x: c.x, y: c.y + c.h * 0.08, w: c.w * 0.74, h: c.h * bh };
      textR = { x: c.x, y: c.y + c.h * (bh + 0.2), w: c.w, h: c.h * (0.8 - bh) };
    }
    if (ctx.alt && !land) bub = { ...bub, x: c.x + c.w - bub.w };
    if (hits(bub, ctx.logo)) {
      const L = ctx.logo;
      if (L.x > bub.x + bub.w / 2) bub = { ...bub, w: Math.max(c.w * 0.42, L.x - bub.x - s * 0.02) };
      else bub = { ...bub, x: L.x + L.w + s * 0.02, w: Math.max(c.w * 0.42, bub.x + bub.w - (L.x + L.w + s * 0.02)) };
      if (hits(bub, L)) bub = { ...bub, y: L.y + L.h + s * 0.01 };
    }
    const tail: Box = tailRight
      ? { x: bub.x + bub.w - s * 0.01, y: bub.y + bub.h * 0.55, w: s * 0.09, h: s * 0.08 }
      : { x: bub.x + bub.w * (ctx.alt ? 0.62 : 0.14), y: bub.y + bub.h - s * 0.01, w: s * 0.09, h: s * 0.09 };
    const tailPts = tailRight ? [0, 0, 1, 0.75, 0, 1] : ctx.alt ? [0.15, 0, 1, 0, 0.85, 1] : [0, 0, 0.85, 0, 0.15, 1];
    const off = s * 0.014;
    const spark1: Box = { x: bub.x + bub.w - s * 0.02, y: bub.y - s * 0.05, w: s * 0.07, h: s * 0.07 };
    const region = ctx.avoidLogo(textR);
    const st = stack(ctx, region, { label: false });
    const q = land
      ? { x: ctx.alt ? c.x + c.w * 0.55 : c.x + c.w * 0.58, y: ctx.alt ? -h * 0.1 : -h * 0.06, w: c.w * 0.5, h: h * 0.9 }
      : { x: w * 0.42, y: tall ? h * 0.36 : h * 0.3, w: w * 0.62, h: h * 0.7 };

    return {
      tone: dark ? 'dark' : 'light',
      layers: compact<Layer>([
        bg('bg', w, h, ctx.background ?? linear(170, C.paper, '#f6e9dc')),
        pattern('halftone', { x: w * 0.45, y: h * 0.35, w: w * 0.55, h: h * 0.65 }, 'halftone', [rgba(C.orange, dark ? 0.3 : 0.22)], ctx.seed, { step: Math.round(s / 34), dir: 'diag', fade: 'radial' }, { name: 'Halftone' }),
        glyph(ctx, 'question', q, '?', { name: 'Question mark', color: rgba(dark ? C.cream : C.blue, 0.07), italic: true, maxSize: Math.round(q.h * 0.95), weight: 600 }),
        rect('bubble-shadow', { ...bub, x: bub.x + off, y: bub.y + off }, dark ? C.night : C.ink, { name: 'Bubble shadow', radius: s * 0.05 }),
        poly('tail-shadow', { ...tail, x: tail.x + off, y: tail.y + off }, tailPts, { name: 'Tail shadow', fill: dark ? C.night : C.ink }),
        rect('bubble', bub, bubbleFill, { name: 'Speech bubble', radius: s * 0.05 }),
        poly('tail', tail, tailPts, { name: 'Bubble tail', fill: bubbleFill }),
        text('bubble-text', ctx.avoidLogo(inset(bub, bub.w * 0.08, bub.h * 0.16)), 'DID YOU KNOW?', {
          name: 'Did you know',
          role: 'decor',
          font: 'condensed',
          weight: 400,
          color: C.cream,
          align: 'center',
          valign: 'middle',
          maxLines: 2,
          lineHeight: 0.92,
          tracking: 0.02,
          maxSize: Math.round(s * (tall ? 0.2 : 0.16)),
          minSize: Math.round(s * 0.04),
        }),
        hits(spark1, ctx.logo) ? null : pattern('spark-1', spark1, 'asterisk', [ctx.fontAlt ? C.orange : C.blue], 1, { spin: 15 }, { name: 'Spark' }),
        pattern('spark-2', { x: bub.x - s * 0.03, y: bub.y + bub.h - s * 0.02, w: s * 0.04, h: s * 0.04 }, 'asterisk', [C.orangeSoft], 1, {}, { name: 'Spark small' }),
        titleLayer(ctx, st.title, {
          color: ink,
          mode: ctx.fontAlt ? 'underline' : 'serif',
          emphColor: ctx.fontAlt ? C.orange : kw,
          emphWeight: ctx.fontAlt ? 800 : 500,
          max: land ? 0.2 : tall ? 0.19 : 0.16,
          isolate: ctx.alt,
          valign: 'middle',
        }),
        subtitleLayer(ctx, st.sub, { color: dark ? C.cream : C.inkSoft }),
      ]),
    };
  },
};

/* ------------------------------------------------------------------ 12. Science Explained */

const scienceExplained: TemplateDef = {
  id: 'science-explained',
  name: 'Science Explained',
  category: 'Educational',
  collections: ['educational', 'devfoundy'],
  description: 'Night stage with rising orbit rings and a faint hex lattice; centred headline and label.',
  tags: ['dark', 'science', 'orbits', 'hex', 'centred'],
  accents: [C.blueLight, C.orange, C.orangeSoft],
  defaultLogo: 'top-left',
  sample: 'How GPS Works',
  sampleSubtitle: 'Satellites, clocks and a little relativity.',
  compose(ctx) {
    const { w, h, lc, content: c } = ctx;
    const s = Math.min(w, h);
    const dark = darkBg(ctx, true);
    const ink = dark ? C.cream : C.ink;
    const kw = readable(ctx.accent, dark);
    const land = lc === 'landscape';
    const tall = lc === 'tall';
    const top = ctx.alt; // orbit system hangs from the top instead of rising from the bottom

    const R = land ? w * 0.56 : tall ? w * 0.95 : w * 0.72;
    const cx = w / 2;
    const cy = top ? (tall ? c.y - R * 0.12 : -R * 0.18) : tall ? c.y + c.h + R * 0.02 : h + R * 0.2;
    const orbit = { x: cx - R, y: cy - R, w: R * 2, h: R * 2 };
    const coreR = R * (land && !top ? 0.26 : 0.2);

    let textR: Box;
    if (top) {
      const y0 = land ? h * 0.3 : tall ? c.y + c.h * 0.42 : h * 0.44;
      textR = { x: c.x + c.w * 0.06, y: y0, w: c.w * 0.88, h: c.y + c.h - y0 };
    } else {
      textR = land
        ? { x: c.x + c.w * 0.08, y: c.y, w: c.w * 0.84, h: c.h * 0.66 }
        : { x: c.x, y: c.y + (tall ? 0 : c.h * 0.04), w: c.w, h: c.h * (tall ? 0.62 : 0.56) };
    }
    const region = ctx.avoidLogo(textR);
    const st = stack(ctx, region);

    return {
      tone: dark ? 'dark' : 'light',
      layers: compact<Layer>([
        bg('bg', w, h, ctx.background ?? radial(0.5, top ? 0.2 : 0.85, 0.9, C.indigoDeep, C.night)),
        pattern('hex', { x: 0, y: 0, w, h }, 'hex', [rgba(C.indigo, 0.16), C.orange], ctx.seed, { r: Math.round(s / 20), line: Math.max(1, s * 0.0016), fill: 0.02, fade: 'radial' }, { name: 'Hex lattice' }),
        ellipse('halo', { x: cx - R * 0.9, y: cy - R * 0.9, w: R * 1.8, h: R * 1.8 }, radial(0.5, 0.5, 0.5, rgba(C.indigo, 0.3), rgba(C.indigo, 0)), { name: 'Halo' }),
        pattern('rings', orbit, 'rings', [C.orange, C.blueLight], ctx.seed, { count: 7, line: Math.max(1.2, s * 0.0028) }, { name: 'Orbit rings' }),
        ellipse('core-glow', { x: cx - coreR * 2.2, y: cy - coreR * 2.2, w: coreR * 4.4, h: coreR * 4.4 }, radial(0.5, 0.5, 0.5, rgba(C.orange, 0.55), rgba(C.orange, 0)), { name: 'Core glow' }),
        ellipse('core', { x: cx - coreR, y: cy - coreR, w: coreR * 2, h: coreR * 2 }, radial(0.35, 0.3, 0.75, C.orangeSoft, C.orange), { name: 'Core' }),
        pattern('particles', { x: 0, y: 0, w, h }, 'particles', [C.cream, C.blueLight], ctx.seed, { count: Math.round((w * h) / 14000), size: s * 0.0028 }, { name: 'Particles', opacity: 0.5 }),
        rect('shade', { x: 0, y: region.y - s * 0.05, w, h: region.h + s * 0.1 }, linear(180, rgba(C.night, 0), rgba(C.night, 0.55), rgba(C.night, 0)), { name: 'Text shade', opacity: dark ? 1 : 0 }),
        ...labelLayers(ctx, region.x, st.labelY, 'Science', { align: 'center', w: region.w, color: ink, star: C.orange }),
        titleLayer(ctx, st.title, {
          color: ink,
          align: 'center',
          font: ctx.fontAlt ? 'grotesk' : 'sans',
          mode: ctx.fontAlt ? 'color' : 'serif',
          emphColor: ctx.fontAlt ? C.orange : kw,
          emphWeight: ctx.fontAlt ? 800 : 500,
          max: land ? 0.21 : tall ? 0.19 : 0.17,
          isolate: ctx.alt && !land,
          shadow: { color: rgba(C.night, 0.6), blur: s * 0.03, x: 0, y: 0 },
        }),
        subtitleLayer(ctx, st.sub, { color: ink, align: 'center' }),
      ]),
    };
  },
};

/* ------------------------------------------------------------------ 13. Mathematics Explained */

const mathExplained: TemplateDef = {
  id: 'mathematics-explained',
  name: 'Mathematics Explained',
  category: 'Educational',
  collections: ['educational', 'academy'],
  description: 'Graph paper with a plotted curve and large faint serif maths symbols beside an ink headline.',
  tags: ['light', 'maths', 'graph paper', 'serif', 'symbols'],
  accents: [C.blue, C.orange, C.band],
  defaultLogo: 'top-left',
  sample: 'Why Hexadecimal?',
  sampleSubtitle: 'Counting in sixteen, explained simply.',
  compose(ctx) {
    const { w, h, lc, content: c } = ctx;
    const s = Math.min(w, h);
    const dark = darkBg(ctx, false);
    const ink = dark ? C.cream : C.ink;
    const kw = readable(ctx.accent, dark);
    const gridC = dark ? C.blueLight : C.blue;
    const land = lc === 'landscape';
    const tall = lc === 'tall';

    let textR: Box;
    let art: Box;
    if (land) {
      const tw = c.w * 0.58;
      textR = ctx.alt ? { x: c.x + c.w - tw, y: c.y, w: tw, h: c.h } : { x: c.x, y: c.y, w: tw, h: c.h };
      art = ctx.alt ? { x: c.x, y: c.y, w: c.w - tw - c.w * 0.04, h: c.h } : { x: c.x + tw + c.w * 0.04, y: c.y, w: c.w - tw - c.w * 0.04, h: c.h };
    } else if (tall) {
      art = { x: c.x, y: c.y, w: c.w, h: c.h * 0.42 };
      textR = { x: c.x, y: c.y + c.h * 0.46, w: c.w, h: c.h * 0.54 };
    } else {
      const ah = lc === 'square' ? 0.4 : 0.42;
      art = { x: c.x, y: c.y, w: c.w, h: c.h * ah };
      textR = { x: c.x, y: c.y + c.h * (ah + 0.04), w: c.w, h: c.h * (0.96 - ah) };
    }
    const region = ctx.avoidLogo(textR);
    const st = stack(ctx, region);

    // plotted curve inside the art area
    const plot: Box = land ? { x: art.x, y: art.y + art.h * 0.34, w: art.w, h: art.h * 0.5 } : { x: art.x + art.w * 0.04, y: art.y + art.h * 0.18, w: art.w * 0.92, h: art.h * 0.72 };
    const N = 48;
    const phase = ctx.rng() * Math.PI;
    const pts: number[] = [];
    const ys: number[] = [];
    for (let i = 0; i <= N; i++) {
      const t = i / N;
      const y = 0.5 - 0.4 * Math.sin(t * Math.PI * 2.4 + phase) * (0.45 + 0.55 * t);
      pts.push(t, y);
      ys.push(y);
    }
    const peak = ys.reduce((bi, y, i) => (y < ys[bi] ? i : bi), Math.round(N * 0.4));
    const dotR = s * 0.014;
    const px = plot.x + (peak / N) * plot.w;
    const py = plot.y + ys[peak] * plot.h;

    // decorative symbols (no claims, just texture)
    const big = land ? art.h * 0.62 : art.h * 0.8;
    const bigBox: Box = land
      ? { x: art.x + art.w - big * 0.85, y: art.y - big * 0.06, w: big, h: big }
      : { x: art.x + art.w - big * 0.7, y: art.y - big * 0.1, w: big, h: big };
    const sm = s * 0.16;
    const syms: [string, Box][] = land
      ? [
          ['π', { x: art.x, y: art.y + art.h * 0.02, w: sm, h: sm }],
          ['∫', { x: art.x + art.w * 0.12, y: art.y + art.h - sm * 1.2, w: sm, h: sm * 1.2 }],
          ['√', { x: art.x + art.w - sm * 1.1, y: art.y + art.h - sm, w: sm, h: sm }],
        ]
      : [
          ['π', { x: art.x + art.w * 0.04, y: art.y + art.h * 0.62, w: sm, h: sm }],
          ['∫', { x: art.x + art.w * 0.32, y: art.y - sm * 0.1, w: sm, h: sm * 1.2 }],
          ['√', { x: art.x + art.w * 0.5, y: art.y + art.h * 0.66, w: sm, h: sm }],
        ];

    return {
      tone: dark ? 'dark' : 'light',
      layers: compact<Layer>([
        bg('bg', w, h, ctx.background ?? C.paper),
        pattern('grid-minor', { x: 0, y: 0, w, h }, 'grid', [rgba(gridC, 0.06)], 1, { cell: Math.round(s / 40), line: 1 }, { name: 'Graph paper' }),
        pattern('grid-major', { x: 0, y: 0, w, h }, 'grid', [rgba(gridC, 0.12)], 1, { cell: Math.round(s / 8), line: Math.max(1, s * 0.0015) }, { name: 'Graph paper (major)' }),
        rect('wash', { x: region.x - s * 0.03, y: region.y - s * 0.03, w: region.w + s * 0.06, h: region.h + s * 0.06 }, rgba(dark ? C.night : C.paper, 0.72), { name: 'Text wash', radius: s * 0.02 }),
        glyph(ctx, 'sym-sigma', bigBox, '∑', { name: 'Sigma', color: rgba(kw, 0.16), maxSize: Math.round(big * 0.9) }),
        ...syms.map(([g, b], i) => glyph(ctx, `sym-${i}`, b, g, { name: `Symbol ${g}`, color: rgba(i === 1 ? C.orange : gridC, i === 1 ? 0.28 : 0.2), italic: g !== '√' })),
        line('axis-x', { x: plot.x, y: plot.y + plot.h * 0.5, w: plot.w, h: 1 }, [0, 0, 1, 0], rgba(ink, 0.35), Math.max(1, s * 0.002), { name: 'X axis' }),
        line('axis-y', { x: plot.x + plot.w * 0.04, y: plot.y - plot.h * 0.05, w: 1, h: plot.h * 1.1 }, [0, 0, 0, 1], rgba(ink, 0.35), Math.max(1, s * 0.002), { name: 'Y axis' }),
        line('curve', plot, pts, C.orange, Math.max(2, s * 0.007), { name: 'Curve' }),
        line('drop', { x: px, y: py, w: 1, h: plot.y + plot.h * 0.5 - py }, [0, 0, 0, 1], rgba(ink, 0.4), Math.max(1, s * 0.002), { name: 'Guide', stroke: { color: rgba(ink, 0.4), width: Math.max(1, s * 0.002), dash: [s * 0.01, s * 0.01] } }),
        ellipse('peak', { x: px - dotR, y: py - dotR, w: dotR * 2, h: dotR * 2 }, dark ? C.night : C.paper, { name: 'Peak', stroke: { color: C.orange, width: Math.max(2, s * 0.005) } }),
        ...labelLayers(ctx, st.title.x, st.labelY, 'Mathematics', { color: dark ? C.cream : C.inkSoft, star: C.orange }),
        titleLayer(ctx, st.title, {
          color: ink,
          font: ctx.fontAlt ? 'grotesk' : 'sans',
          mode: ctx.fontAlt ? 'box' : 'serif',
          emphColor: ctx.fontAlt ? C.orange : kw,
          boxText: C.cream,
          emphWeight: ctx.fontAlt ? 800 : 500,
          max: land ? 0.2 : tall ? 0.19 : 0.16,
          isolate: ctx.alt,
        }),
        subtitleLayer(ctx, st.sub, { color: dark ? C.cream : C.inkSoft }),
      ]),
    };
  },
};

/* ------------------------------------------------------------------ 14. Visual Learning */

const visualLearning: TemplateDef = {
  id: 'visual-learning',
  name: 'Visual Learning',
  category: 'Educational',
  collections: ['educational'],
  description: 'A framed cream card with a chart illustration on a deep indigo stage, headline opposite.',
  tags: ['dark', 'chart', 'card', 'data', 'visual'],
  accents: [C.blueLight, C.orangeSoft, C.orange],
  defaultLogo: 'top-left',
  sample: 'RAM vs Storage',
  sampleSubtitle: 'Where your data lives, and why it matters.',
  compose(ctx) {
    const { w, h, lc, content: c } = ctx;
    const s = Math.min(w, h);
    const dark = darkBg(ctx, true);
    const ink = dark ? C.cream : C.ink;
    const kw = readable(ctx.accent, dark);
    const land = lc === 'landscape';
    const tall = lc === 'tall';
    const artStart = ctx.alt;

    let textR: Box;
    let artR: Box;
    if (land) {
      const tw = c.w * 0.5;
      const gap = c.w * 0.06;
      textR = artStart ? { x: c.x + c.w - tw, y: c.y, w: tw, h: c.h } : { x: c.x, y: c.y, w: tw, h: c.h };
      artR = artStart ? { x: c.x, y: c.y, w: c.w - tw - gap, h: c.h } : { x: c.x + tw + gap, y: c.y, w: c.w - tw - gap, h: c.h };
    } else if (tall) {
      artR = { x: c.x, y: c.y, w: c.w, h: c.h * 0.42 };
      textR = { x: c.x, y: c.y + c.h * 0.48, w: c.w, h: c.h * 0.52 };
    } else {
      const th = lc === 'square' ? 0.46 : 0.46;
      textR = { x: c.x, y: c.y, w: c.w, h: c.h * th };
      artR = { x: c.x, y: c.y + c.h * (th + 0.05), w: c.w, h: c.h * (0.95 - th) };
    }
    let card = fit(artR, tall ? 1.05 : 1.3, land ? 0.94 : 0.92);
    if (hits(card, ctx.logo)) card = fit(ctx.avoidLogo(artR), 1.3, 0.94);
    const back = { x: card.x + s * 0.05, y: card.y - s * 0.04, w: card.w, h: card.h };
    const pad = card.w * 0.05;
    const region = ctx.avoidLogo(textR);
    const st = stack(ctx, region);

    return {
      tone: dark ? 'dark' : 'light',
      layers: compact<Layer>([
        bg('bg', w, h, ctx.background ?? linear(200, C.band, C.night)),
        pattern('grid', { x: 0, y: 0, w, h }, 'grid', [rgba(C.indigo, 0.1)], 1, { cell: Math.round(s / 10), fade: artStart ? 'left' : 'right' }, { name: 'Grid' }),
        ellipse('glow', { x: card.x - card.w * 0.3, y: card.y - card.h * 0.3, w: card.w * 1.6, h: card.h * 1.6 }, radial(0.5, 0.5, 0.5, rgba(C.indigo, 0.35), rgba(C.indigo, 0)), { name: 'Glow' }),
        rect('card-back', back, C.blue, { name: 'Back card', radius: s * 0.03, rotation: 5, stroke: { color: rgba(C.blueLight, 0.35), width: Math.max(1, s * 0.002) } }),
        rect('card', card, C.cream, { name: 'Card', radius: s * 0.03, shadow: { color: rgba(C.night, 0.55), blur: s * 0.06, x: 0, y: s * 0.02 } }),
        pattern('chart', inset(card, pad, pad), 'window', [C.orange, C.blue], ctx.seed, { dark: false, layout: 'chart' }, { name: 'Chart window' }),
        rect('chip', { x: card.x - s * 0.025, y: card.y + card.h * 0.72, w: s * 0.11, h: s * 0.11 }, C.orange, { name: 'Chip', radius: s * 0.022, shadow: { color: rgba(C.night, 0.4), blur: s * 0.03, x: 0, y: s * 0.01 } }),
        pattern('chip-mark', { x: card.x - s * 0.025 + s * 0.025, y: card.y + card.h * 0.72 + s * 0.025, w: s * 0.06, h: s * 0.06 }, 'asterisk', [C.cream], 1, {}, { name: 'Chip mark' }),
        ...labelLayers(ctx, st.title.x, st.labelY, 'Visual guide', { color: ink, star: C.orange }),
        titleLayer(ctx, st.title, {
          color: ink,
          font: ctx.fontAlt ? 'grotesk' : 'sans',
          mode: ctx.fontAlt ? 'underline' : 'serif',
          emphColor: ctx.fontAlt ? C.orange : kw,
          emphWeight: ctx.fontAlt ? 800 : 500,
          max: land ? 0.21 : tall ? 0.2 : 0.17,
          isolate: ctx.alt,
        }),
        subtitleLayer(ctx, st.sub, { color: ink }),
      ]),
    };
  },
};

/* ------------------------------------------------------------------ 15. Concept Breakdown */

const conceptBreakdown: TemplateDef = {
  id: 'concept-breakdown',
  name: 'Concept Breakdown',
  category: 'Educational',
  collections: ['educational', 'academy'],
  description: 'Headline on top, three connected numbered blocks underneath; stacks vertically in tall formats.',
  tags: ['dark', 'steps', 'numbers', 'structure', 'breakdown'],
  accents: [C.orange, C.blueLight, C.orangeSoft],
  defaultLogo: 'top-right',
  sample: 'How DNS Works',
  sampleSubtitle: 'Three steps from name to address.',
  compose(ctx) {
    const { w, h, lc, content: c } = ctx;
    const s = Math.min(w, h);
    const dark = darkBg(ctx, true);
    const ink = dark ? C.cream : C.ink;
    const kw = readable(ctx.accent === C.orange ? C.blueLight : ctx.accent, dark);
    const land = lc === 'landscape';
    const tall = lc === 'tall';
    const vertical = tall;

    const th = land ? 0.5 : tall ? 0.4 : lc === 'square' ? 0.46 : 0.46;
    const textR: Box = { x: c.x, y: c.y, w: c.w, h: c.h * th };
    const area: Box = { x: c.x, y: c.y + c.h * (th + 0.06), w: c.w, h: c.h * (0.94 - th) };
    const region = ctx.avoidLogo(textR);
    const st = stack(ctx, region);
    const hl = ctx.alt ? 0 : 1;

    const blocks: Box[] = [];
    const gap = vertical ? area.h * 0.09 : area.w * 0.06;
    if (vertical) {
      const bh = (area.h - gap * 2) / 3;
      for (let i = 0; i < 3; i++) blocks.push({ x: area.x, y: area.y + i * (bh + gap), w: area.w, h: bh });
    } else {
      const bw = (area.w - gap * 2) / 3;
      for (let i = 0; i < 3; i++) blocks.push({ x: area.x + i * (bw + gap), y: area.y, w: bw, h: area.h });
    }
    const lw = Math.max(1.5, s * 0.004);
    const layers: (Layer | null)[] = [];
    // connectors
    for (let i = 0; i < 2; i++) {
      const a = blocks[i];
      const b = blocks[i + 1];
      const g: Box = vertical
        ? { x: a.x + s * 0.09, y: a.y + a.h, w: 1, h: b.y - a.y - a.h }
        : { x: a.x + a.w, y: a.y + a.h / 2, w: b.x - a.x - a.w, h: 1 };
      layers.push(line(`link-${i}`, g, vertical ? [0, 0, 0, 1] : [0, 0, 1, 0], rgba(C.blueLight, 0.6), lw, { name: `Connector ${i + 1}`, stroke: { color: rgba(C.blueLight, 0.6), width: lw, dash: [lw * 2, lw * 2.5] } }));
      const d = s * 0.018;
      const cxp = vertical ? g.x : g.x + g.w / 2;
      const cyp = vertical ? g.y + g.h / 2 : g.y;
      layers.push(ellipse(`node-${i}`, { x: cxp - d / 2, y: cyp - d / 2, w: d, h: d }, C.orange, { name: `Node ${i + 1}` }));
    }
    blocks.forEach((b, i) => {
      const on = i === hl;
      const fill = on ? C.orange : dark ? C.night2 : C.surface;
      const fg = on ? C.night : ink;
      layers.push(rect(`block-${i}`, b, fill, { name: `Block ${i + 1}`, radius: s * 0.025, stroke: on ? undefined : { color: dark ? C.nightLine : C.line, width: Math.max(1, s * 0.002) }, shadow: on ? { color: rgba(C.orange, 0.35), blur: s * 0.05, x: 0, y: 0 } : undefined }));
      const p = s * 0.03;
      const numBox: Box = vertical
        ? { x: b.x + p, y: b.y + p * 0.6, w: s * 0.2, h: b.h - p * 1.2 }
        : { x: b.x + p, y: b.y + p * 0.6, w: b.w - p * 2, h: Math.min(b.h * 0.5, s * 0.14) };
      const nb = ctx.avoidLogo(numBox);
      layers.push(
        text(`num-${i}`, nb, `0${i + 1}`, {
          name: `Number ${i + 1}`,
          role: 'decor',
          font: ctx.fontAlt ? 'serif' : 'mono',
          italic: ctx.fontAlt,
          weight: ctx.fontAlt ? 500 : 700,
          color: fg,
          valign: vertical ? 'middle' : 'top',
          maxLines: 1,
          tracking: ctx.fontAlt ? 0 : -0.02,
          maxSize: Math.round(Math.min(numBox.h * 0.9, s * 0.12)),
          minSize: Math.round(s * 0.03),
        }),
      );
      // skeleton lines: suggest content without inventing any
      const sk: Box = vertical
        ? { x: b.x + s * 0.24, y: b.y + b.h * 0.32, w: b.w - s * 0.24 - p * 1.5, h: b.h * 0.36 }
        : { x: b.x + p, y: b.y + b.h * 0.6, w: b.w - p * 2, h: b.h * 0.28 };
      const lh = Math.max(3, Math.min(sk.h * 0.22, s * 0.014));
      [1, 0.62].forEach((f, j) =>
        layers.push(rect(`skel-${i}-${j}`, { x: sk.x, y: sk.y + j * (sk.h - lh), w: sk.w * f, h: lh }, rgba(fg, on ? 0.45 : 0.2), { name: `Skeleton ${i + 1}.${j + 1}`, radius: lh / 2 })),
      );
    });

    return {
      tone: dark ? 'dark' : 'light',
      layers: compact<Layer>([
        bg('bg', w, h, ctx.background ?? linear(180, C.night, C.night2)),
        pattern('dots', { x: 0, y: 0, w, h }, 'dots', [rgba(C.cream, 0.08)], ctx.seed, { step: Math.round(s / 30), r: s * 0.002, fade: 'top' }, { name: 'Dot grid' }),
        ellipse('glow', { x: area.x - area.w * 0.1, y: area.y - area.h * 0.3, w: area.w * 1.2, h: area.h * 1.6 }, radial(0.5, 0.5, 0.5, rgba(C.blue, 0.4), rgba(C.blue, 0)), { name: 'Glow' }),
        ...layers,
        ...labelLayers(ctx, st.title.x, st.labelY, 'Breakdown', { color: ink, star: C.orange }),
        titleLayer(ctx, st.title, {
          color: ink,
          font: ctx.fontAlt ? 'grotesk' : 'sans',
          mode: ctx.fontAlt ? 'color' : 'serif',
          emphColor: ctx.fontAlt ? C.orange : kw,
          emphWeight: ctx.fontAlt ? 800 : 500,
          max: land ? 0.19 : tall ? 0.19 : 0.16,
          valign: 'bottom',
        }),
        subtitleLayer(ctx, st.sub, { color: ink }),
      ]),
    };
  },
};

/* ------------------------------------------------------------------ 16. Academic Minimalism */

const academicMinimalism: TemplateDef = {
  id: 'academic-minimalism',
  name: 'Academic Minimalism',
  category: 'Educational',
  collections: ['educational', 'academy'],
  description: 'Off-white page, large serif headline, hairline rules, a small mono label and generous whitespace.',
  tags: ['light', 'minimal', 'serif', 'editorial', 'academic'],
  accents: [C.blue, C.orange, C.band],
  defaultLogo: 'bottom-right',
  sample: 'The Theory of Computation',
  sampleSubtitle: 'A quiet introduction to what machines can do.',
  compose(ctx) {
    const { w, h, lc, content: c } = ctx;
    const s = Math.min(w, h);
    const dark = darkBg(ctx, false);
    const ink = dark ? C.cream : C.ink;
    const hair = rgba(ink, dark ? 0.3 : 0.28);
    const kw = readable(ctx.accent, dark);
    const land = lc === 'landscape';
    const tall = lc === 'tall';
    const centred = ctx.alt;
    const hw = Math.max(1, s * 0.0016);

    const m = s * 0.02;
    const top = c.y + m;
    const bottom = c.y + c.h - m;
    // text block: lower-left editorial placement, or centred
    const tw = centred ? c.w * 0.86 : land ? c.w * 0.7 : c.w * 0.92;
    const tx = centred ? c.x + (c.w - tw) / 2 : c.x;
    const ty = land ? c.y + c.h * 0.24 : tall ? c.y + c.h * 0.26 : c.y + c.h * 0.22;
    const tH = land ? c.h * 0.62 : tall ? c.h * 0.56 : c.h * 0.62;
    const region = ctx.avoidLogo({ x: tx, y: ty, w: tw, h: tH });
    const st = stack(ctx, region, { label: false });
    const vx = c.x + c.w * (land ? 0.78 : 0.86);

    return {
      tone: dark ? 'dark' : 'light',
      layers: compact<Layer>([
        bg('bg', w, h, ctx.background ?? C.surface),
        pattern('noise', { x: 0, y: 0, w, h }, 'noise', [dark ? C.cream : C.ink], ctx.seed, { density: 0.02, alpha: 0.12 }, { name: 'Paper grain' }),
        line('rule-top', { x: c.x, y: top + s * 0.06, w: c.w, h: 1 }, [0, 0, 1, 0], hair, hw, { name: 'Top rule' }),
        line('rule-bottom', { x: c.x, y: bottom, w: centred ? c.w : c.w * 0.6, h: 1 }, [0, 0, 1, 0], hair, hw, { name: 'Bottom rule' }),
        centred ? null : line('rule-v', { x: vx, y: top + s * 0.06, w: 1, h: Math.max(s * 0.04, region.y - s * 0.06 - (top + s * 0.06)) }, [0, 0, 0, 1], hair, hw, { name: 'Margin rule' }),
        rect('accent-rule', { x: centred ? c.x + (c.w - s * 0.06) / 2 : tx, y: region.y - s * 0.03, w: s * 0.06, h: Math.max(2, s * 0.004) }, C.orange, { name: 'Accent rule' }),
        ...labelLayers(ctx, centred ? c.x : c.x, top, 'Lecture notes', { color: dark ? C.cream : C.muted, star: C.orange, size: 0.022, align: centred ? 'center' : undefined, w: centred ? c.w : c.w * 0.6 }),
        titleLayer(ctx, st.title, {
          color: ink,
          font: 'serif',
          weight: ctx.fontAlt ? 600 : 500,
          align: centred ? 'center' : 'left',
          valign: centred ? 'middle' : 'top',
          tracking: -0.02,
          lineHeight: 1.06,
          mode: ctx.fontAlt ? 'underline' : 'color',
          emphColor: kw,
          emphItalic: !ctx.fontAlt,
          emphWeight: ctx.fontAlt ? 600 : 500,
          max: land ? 0.19 : tall ? 0.17 : 0.14,
          isolate: ctx.alt && !land,
        }),
        subtitleLayer(ctx, st.sub, { color: dark ? C.cream : C.inkSoft, font: 'serif', italic: true, align: centred ? 'center' : 'left' }),
      ]),
    };
  },
};

export const templates: TemplateDef[] = [
  cleanEducational,
  csExplained,
  didYouKnow,
  scienceExplained,
  mathExplained,
  visualLearning,
  conceptBreakdown,
  academicMinimalism,
];
