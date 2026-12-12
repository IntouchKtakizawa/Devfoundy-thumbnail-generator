import { ACADEMY_URL_SHORT, C, SCHOOL } from '../../brand/tokens';
import { bg, ellipse, line, linear, pattern, poly, radial, rect, text } from '../../core/kit';
import type { Layer, Paint } from '../../core/types';
import { isDark, mix, rgba } from '../../core/util';
import { intersects, type Box } from '../../engine/title';
import { compact, fit, labelLayers, stack, subtitleLayer, titleLayer } from '../helpers';
import type { TemplateContext, TemplateDef } from '../types';

// ---------------------------------------------------------------- shared bits

/** Base fill + whether the stage reads as dark (respects the user's background override). */
function stage(ctx: TemplateContext, fallback: Paint, darkDefault: boolean) {
  const dark = ctx.background ? isDark(ctx.background) : darkDefault;
  return { fill: ctx.background ?? fallback, dark, ink: dark ? C.cream : C.ink };
}

/** Move a decorative/text box vertically so it clears the protected logo. */
function clearLogo(ctx: TemplateContext, b: Box): Box {
  if (!intersects(b, ctx.logo, 0)) return b;
  const gap = Math.min(ctx.w, ctx.h) * 0.02;
  const logoTop = ctx.logo.y + ctx.logo.h / 2 < ctx.h / 2;
  return { ...b, y: logoTop ? ctx.logo.y + ctx.logo.h + gap : ctx.logo.y - b.h - gap };
}

/** avoidLogo with extra clearance (the logo grows a backing plate on low-contrast stages such as orange). */
function avoidWide(ctx: TemplateContext, b: Box, padRatio = 0.03): Box {
  const pad = Math.min(ctx.w, ctx.h) * padRatio;
  const l = { x: ctx.logo.x - pad, y: ctx.logo.y - pad, w: ctx.logo.w + pad * 2, h: ctx.logo.h + pad * 2 };
  if (!intersects(b, l, 0)) return b;
  const options: Box[] = [
    { x: b.x, y: l.y + l.h, w: b.w, h: b.y + b.h - (l.y + l.h) },
    { x: b.x, y: b.y, w: b.w, h: l.y - b.y },
    { x: b.x, y: b.y, w: l.x - b.x, h: b.h },
    { x: l.x + l.w, y: b.y, w: b.x + b.w - (l.x + l.w), h: b.h },
  ].filter((o) => o.w > 0 && o.h > 0);
  return options.length ? options.reduce((best, o) => (o.w * o.h > best.w * best.h ? o : best)) : b;
}

/** Estimated width of a mono uppercase label at a given size (advance 0.6em + 0.2em tracking). */
const monoWidth = (value: string, size: number) => value.length * size * 0.8;

/**
 * The house CTA pill: orange, mono uppercase, hard offset shadow. It carries the label (user label overrides).
 * Returns the layers and the pill's box so callers can stack beneath it.
 */
function pill(
  ctx: TemplateContext,
  x: number,
  y: number,
  value: string,
  o: { size?: number; fill?: string; color?: string; shadow?: string; center?: boolean; maxW?: number } = {},
): { layers: Layer[]; box: Box } {
  const s = Math.min(ctx.w, ctx.h);
  const size = Math.round(s * (o.size ?? 0.028));
  const label = (ctx.label || value).toUpperCase();
  const ph = size * 2.3;
  const pw = Math.min(monoWidth(label, size) + size * 2.6, o.maxW ?? ctx.content.w);
  const box = clearLogo(ctx, { x: o.center ? x - pw / 2 : x, y, w: pw, h: ph });
  const off = Math.max(3, size * 0.24);
  return {
    box,
    layers: [
      rect('label-pill', box, o.fill ?? C.orange, { name: 'Label pill', radius: ph / 2, shadow: { color: o.shadow ?? C.night, blur: 0, x: off, y: off } }),
      text('label', { x: box.x + size * 1.1, y: box.y, w: box.w - size * 2.2, h: ph }, label, {
        name: 'Label',
        role: 'label',
        font: 'mono',
        weight: 700,
        maxSize: size,
        minSize: Math.round(size * 0.6),
        tracking: 0.18,
        color: o.color ?? C.night,
        align: 'center',
        valign: 'middle',
        maxLines: 1,
      }),
    ],
  };
}

// ---------------------------------------------------------------- 33. Product Announcement

const productAnnouncement: TemplateDef = {
  id: 'product-announcement',
  name: 'Product Announcement',
  category: 'Marketing',
  collections: ['product', 'devfoundy'],
  description: 'Centred launch headline with a floating product window rising on a soft orange glow.',
  tags: ['launch', 'product', 'introducing', 'centred', 'dark'],
  accents: [C.orange, C.blueLight, C.orangeSoft],
  defaultLogo: 'top-left',
  sample: 'Meet The New Learning Dashboard',
  sampleSubtitle: 'Everything you are learning, in one place.',
  compose(ctx) {
    const { w, h, lc } = ctx;
    const s = Math.min(w, h);
    const c = ctx.content;
    const st0 = stage(ctx, linear(180, C.indigoDeep, C.night, C.night), true);
    const beside = lc === 'landscape' && ctx.alt;
    const labelSize = Math.round(s * 0.026);
    const labelText = (ctx.label || 'Introducing').toUpperCase();
    const labelW = monoWidth(labelText, labelSize) + labelSize * 3;

    let textR: Box;
    let card: Box;
    if (beside) {
      textR = { x: c.x, y: c.y, w: c.w * 0.5, h: c.h };
      card = fit(ctx.avoidLogo({ x: c.x + c.w * 0.56, y: c.y + c.h * 0.1, w: c.w * 0.44, h: c.h * 0.8 }), 1.3);
    } else {
      const split = lc === 'landscape' ? 0.54 : lc === 'square' ? 0.5 : lc === 'portrait' ? 0.5 : 0.46;
      textR = { x: c.x, y: c.y, w: c.w, h: h * split - c.y };
      const cw = lc === 'landscape' ? w * 0.54 : lc === 'tall' ? c.w * 0.98 : w * 0.72;
      const cy = textR.y + textR.h + s * 0.06;
      const ch = lc === 'tall' ? Math.min(cw / 1.3, c.y + c.h - cy) : cw / 1.3;
      card = { x: lc === 'tall' ? c.x + (c.w - cw) / 2 : (w - cw) / 2, y: cy, w: cw, h: ch };
    }
    const labelX = beside ? textR.x : w / 2 - labelW / 2;
    const st = stack(ctx, textR);
    const back = { x: card.x + card.w * 0.07, y: card.y - card.h * 0.09, w: card.w * 0.86, h: card.h };
    return {
      tone: st0.dark ? 'dark' : 'light',
      layers: compact([
        bg('bg', w, h, st0.fill),
        ellipse('halo', { x: w / 2 - w * 0.6, y: -h * 0.55, w: w * 1.2, h: h * 1.05 }, radial(0.5, 0.5, 0.5, rgba(C.blue, 0.55), rgba(C.blue, 0)), { name: 'Top halo' }),
        pattern('dots', { x: 0, y: 0, w, h }, 'dots', [rgba(C.cream, st0.dark ? 0.09 : 0.18)], ctx.seed, { step: Math.round(s / 30), r: Math.max(1, s * 0.0016), fade: 'radial' }, { name: 'Dot field' }),
        ellipse('card-glow', { x: card.x - card.w * 0.35, y: card.y + card.h * 0.1, w: card.w * 1.7, h: card.h * 1.25 }, radial(0.5, 0.5, 0.5, rgba(C.orange, 0.55), rgba(C.orange, 0)), { name: 'Orange glow' }),
        pattern('card-back', back, 'glass', [C.blueLight], 1, { alpha: 0.2, radius: Math.min(back.w, back.h) * 0.05 }, { name: 'Glass panel' }),
        pattern('card', card, 'window', [ctx.accent === C.blueLight ? C.blueLight : C.orange, C.blueLight], ctx.seed, { dark: true, layout: ctx.fontAlt ? 'chart' : 'cards' }, {
          name: 'Product window',
          shadow: { color: rgba(C.night, 0.7), blur: s * 0.06, x: 0, y: s * 0.02 },
        }),
        ...labelLayers(ctx, labelX, st.labelY, 'Introducing', { color: st0.ink, star: C.orange, w: beside ? textR.w : labelW, align: beside ? undefined : undefined }),
        titleLayer(ctx, st.title, {
          align: beside ? 'left' : 'center',
          color: st0.ink,
          mode: ctx.fontAlt ? 'color' : 'serif',
          emphColor: ctx.fontAlt ? C.orange : ctx.accent,
          emphWeight: ctx.fontAlt ? 800 : 500,
          font: ctx.fontAlt ? 'grotesk' : undefined,
          max: lc === 'landscape' ? (beside ? 0.17 : 0.16) : 0.15,
          isolate: ctx.alt,
        }),
        subtitleLayer(ctx, st.sub, { align: beside ? 'left' : 'center', color: st0.ink }),
      ]),
    };
  },
};

// ---------------------------------------------------------------- 34. New Course Launch

const SCHOOLS = Object.values(SCHOOL);

const newCourseLaunch: TemplateDef = {
  id: 'new-course-launch',
  name: 'New Course Launch',
  category: 'Marketing',
  collections: ['academy', 'product'],
  description: 'Paper stage with a stacked course-cover card in a school colour and the orange NEW COURSE pill.',
  tags: ['academy', 'course', 'launch', 'light', 'card'],
  accents: [C.blue, C.orange, C.band],
  defaultLogo: 'bottom-left',
  logoVariant: 'academy',
  sample: 'Learn To Code From Zero',
  sampleSubtitle: 'A new course on DevFoundy Academy.',
  compose(ctx) {
    const { w, h, lc } = ctx;
    const s = Math.min(w, h);
    const c = ctx.content;
    const st0 = stage(ctx, linear(170, C.paper, '#f6e9dc'), false);
    const school = SCHOOLS[Math.floor(ctx.rng() * SCHOOLS.length)];
    const others = SCHOOLS.filter((x) => x !== school);
    const backA = others[Math.floor(ctx.rng() * others.length)];
    const backB = others.filter((x) => x !== backA)[Math.floor(ctx.rng() * (others.length - 1))];
    const land = lc === 'landscape';
    const artStart = land && ctx.alt;

    let textR: Box;
    let artR: Box;
    let aspect: number;
    if (land) {
      const tw = c.w * 0.56;
      textR = { x: artStart ? c.x + c.w - tw : c.x, y: c.y, w: tw, h: c.h };
      artR = { x: artStart ? c.x : c.x + tw + c.w * 0.06, y: c.y + c.h * 0.04, w: c.w - tw - c.w * 0.06, h: c.h * 0.92 };
      aspect = 0.78;
    } else {
      const share = lc === 'square' ? 0.5 : lc === 'portrait' ? 0.5 : 0.46;
      textR = { x: c.x, y: c.y, w: c.w, h: c.h * share };
      artR = { x: c.x + c.w * 0.3, y: c.y + c.h * (share + 0.05), w: c.w * 0.7, h: c.h * (0.95 - share) };
      aspect = lc === 'tall' ? 0.9 : 1.2;
    }
    const card = fit(avoidWide(ctx, artR, 0.03), aspect, 0.92);
    const r = Math.min(card.w, card.h) * 0.06;
    const off = s * 0.016;
    const pad = Math.min(card.w, card.h) * 0.09;
    const tagSize = Math.round(Math.max(s * 0.02, Math.min(card.w, card.h) * 0.075));
    const starSize = Math.min(card.w, card.h) * 0.56;

    const p = pill(ctx, textR.x, textR.y, 'New course', { shadow: C.ink, size: 0.032 });
    const titleTop = p.box.y + p.box.h + s * 0.04;
    const st = stack(ctx, { x: textR.x, y: titleTop, w: textR.w, h: textR.y + textR.h - titleTop }, { label: false });
    return {
      tone: st0.dark ? 'dark' : 'light',
      layers: compact([
        bg('bg', w, h, st0.fill),
        pattern('grid', { x: 0, y: 0, w, h }, 'grid', [rgba(st0.dark ? C.cream : C.ink, 0.06)], ctx.seed, { cell: Math.round(s / 11), fade: 'radial' }, { name: 'Paper grid' }),
        rect('card-back-b', card, backB, { name: 'Back card', radius: r, rotation: 8, opacity: 0.9, stroke: { color: C.ink, width: Math.max(2, s * 0.003) } }),
        rect('card-back-a', card, backA, { name: 'Back card', radius: r, rotation: -5, stroke: { color: C.ink, width: Math.max(2, s * 0.003) } }),
        rect('card', card, school, { name: 'Course cover', radius: r, stroke: { color: C.ink, width: Math.max(2, s * 0.003) }, shadow: { color: C.ink, blur: 0, x: off, y: off } }),
        pattern('card-star', { x: card.x + card.w - starSize - pad * 0.6, y: card.y + card.h - starSize - pad * 0.6, w: starSize, h: starSize }, 'asterisk', [C.ink], 1, { spin: ctx.alt ? 22.5 : 0 }, { name: 'Course asterisk' }),
        text('card-tag', ctx.avoidLogo({ x: card.x + pad, y: card.y + pad, w: card.w - pad * 2, h: tagSize * 1.4 }), 'COURSE', {
          name: 'Card tag', role: 'decor', font: 'mono', weight: 700, maxSize: tagSize, minSize: Math.round(tagSize * 0.6), tracking: 0.22, color: C.ink, valign: 'middle', maxLines: 1,
        }),
        rect('card-rule', { x: card.x + pad, y: card.y + pad + tagSize * 1.9, w: card.w * 0.28, h: Math.max(2, s * 0.004) }, C.ink, { name: 'Card rule' }),
        ...p.layers,
        titleLayer(ctx, st.title, {
          color: st0.ink,
          mode: ctx.fontAlt ? 'underline' : 'serif',
          emphColor: ctx.fontAlt ? C.orange : ctx.accent,
          emphWeight: ctx.fontAlt ? 800 : 500,
          max: land ? 0.17 : 0.15,
          isolate: ctx.alt,
          valign: land ? 'middle' : 'top',
        }),
        subtitleLayer(ctx, st.sub, { color: st0.ink, opacity: 0.75 }),
      ]),
    };
  },
};

// ---------------------------------------------------------------- 35. DevFoundy Academy

const devfoundyAcademy: TemplateDef = {
  id: 'devfoundy-academy',
  name: 'DevFoundy Academy',
  category: 'Marketing',
  collections: ['academy'],
  description: 'The Academy carousel look: brand-blue band, cream headline, blue-light serif accent, 3D bars or asterisk and the Academy URL.',
  tags: ['academy', 'brand', 'blue', 'carousel', 'serif'],
  accents: [C.blueLight, C.orangeSoft, C.cream],
  defaultLogo: 'top-right',
  logoVariant: 'academy',
  sample: 'Learn To Code From Zero',
  sampleSubtitle: 'Free courses, built for beginners.',
  compose(ctx) {
    const { w, h, lc } = ctx;
    const s = Math.min(w, h);
    const c = ctx.content;
    const st0 = stage(ctx, linear(170, C.blue, C.band), true);
    const land = lc === 'landscape';
    const urlSize = Math.round(s * 0.024);
    const urlH = urlSize * 1.6;

    let textR: Box;
    let artR: Box;
    if (land) {
      textR = { x: c.x, y: c.y, w: c.w * 0.58, h: c.h - urlH - s * 0.03 };
      artR = { x: c.x + c.w * 0.6, y: c.y + c.h * 0.22, w: c.w * 0.4, h: c.h * 0.78 };
    } else {
      const share = lc === 'tall' ? 0.5 : 0.52;
      textR = { x: c.x, y: c.y, w: c.w, h: c.h * share };
      artR = { x: c.x + c.w * 0.3, y: c.y + c.h * (share + 0.05), w: c.w * 0.7, h: c.h * (0.95 - share) - urlH };
    }
    const art = ctx.avoidLogo(artR);
    const st = stack(ctx, textR);
    const urlBox = ctx.avoidLogo({ x: c.x, y: c.y + c.h - urlH, w: land ? c.w * 0.55 : c.w * 0.62, h: urlH });

    const decor: Layer[] = [];
    if (ctx.alt) {
      const size = Math.min(art.w, art.h) * 1.0;
      const ax = art.x + (art.w - size) / 2;
      const ay = art.y + (art.h - size) / 2;
      const depth = 7;
      const step = size * 0.012;
      for (let i = depth; i > 0; i--) {
        decor.push(pattern(`star-depth-${i}`, { x: ax + i * step, y: ay + i * step, w: size, h: size }, 'asterisk', [mix(C.band, C.night, 0.3 + (i / depth) * 0.3)], 1, { spin: 12 }, { name: 'Asterisk depth' }));
      }
      decor.push(pattern('star', { x: ax, y: ay, w: size, h: size }, 'asterisk', [C.orange], 1, { spin: 12 }, { name: 'Brand asterisk' }));
    } else {
      const box = fit(art, 1.25);
      decor.push(
        pattern('bars', box, 'iso', [C.orange, C.blueLight], ctx.seed, { bars: 6, shape: 'rise', highlight: 5 }, { name: '3D bars' }),
      );
    }
    return {
      tone: st0.dark ? 'dark' : 'light',
      layers: compact([
        bg('bg', w, h, st0.fill),
        ellipse('glow', { x: art.x - art.w * 0.3, y: art.y - art.h * 0.2, w: art.w * 1.6, h: art.h * 1.4 }, radial(0.5, 0.5, 0.5, rgba(C.indigo, 0.45), rgba(C.indigo, 0)), { name: 'Glow' }),
        pattern('dots', { x: 0, y: 0, w, h }, 'dots', [rgba(C.cream, 0.14)], ctx.seed, { step: Math.round(s / 26), r: Math.max(1, s * 0.0018), fade: land ? 'right' : 'bottom' }, { name: 'Dot field' }),
        rect('band', { x: 0, y: h - s * 0.012, w, h: s * 0.012 }, C.orange, { name: 'Orange band' }),
        ...decor,
        ...labelLayers(ctx, st.title.x, st.labelY, 'DevFoundy Academy', { color: st0.ink, star: C.orange }),
        titleLayer(ctx, st.title, {
          color: st0.ink,
          mode: 'serif',
          emphColor: ctx.accent,
          emphWeight: 500,
          font: ctx.fontAlt ? 'grotesk' : undefined,
          max: land ? 0.18 : 0.16,
          isolate: ctx.alt,
          emphScale: ctx.alt ? 1.12 : 1,
        }),
        subtitleLayer(ctx, st.sub, { color: st0.ink }),
        text('url', urlBox, `↗ ${ACADEMY_URL_SHORT}`, {
          name: 'Academy URL', role: 'decor', font: 'mono', weight: 500, maxSize: urlSize, minSize: Math.round(urlSize * 0.6), tracking: 0.02, color: st0.ink, opacity: 0.8, valign: 'middle', maxLines: 1,
        }),
      ]),
    };
  },
};

// ---------------------------------------------------------------- 36. Feature Announcement

const featureAnnouncement: TemplateDef = {
  id: 'feature-announcement',
  name: 'Feature Announcement',
  category: 'Marketing',
  collections: ['product', 'devfoundy'],
  description: 'NEW FEATURE pill and headline opposite a UI panel with the new part ringed in orange.',
  tags: ['feature', 'product', 'ui', 'highlight', 'dark'],
  accents: [C.orange, C.blueLight, C.orangeSoft],
  defaultLogo: 'top-left',
  sample: 'Meet The New Learning Dashboard',
  sampleSubtitle: 'Track every lesson at a glance.',
  compose(ctx) {
    const { w, h, lc } = ctx;
    const s = Math.min(w, h);
    const c = ctx.content;
    const st0 = stage(ctx, linear(180, C.night, C.night2), true);
    const land = lc === 'landscape';
    const artLeft = land && ctx.alt;

    let textR: Box;
    let panel: Box;
    if (land) {
      const pw = w * 0.54;
      const ph = pw / 1.4;
      textR = { x: artLeft ? c.x + c.w * 0.54 : c.x, y: c.y, w: c.w * 0.46, h: c.h };
      const py = Math.max((h - ph) / 2, artLeft && ctx.logo.x < w / 2 && ctx.logo.y < h / 2 ? ctx.logo.y + ctx.logo.h + s * 0.02 : 0);
      panel = { x: artLeft ? -w * 0.06 : w * 0.52, y: py, w: pw, h: ph };
    } else {
      const share = lc === 'tall' ? 0.48 : 0.5;
      textR = { x: c.x, y: c.y, w: c.w, h: c.h * share };
      const py = c.y + c.h * (share + 0.06);
      const limit = lc === 'tall' ? c.y + c.h : h - s * 0.05;
      const pw = Math.min(lc === 'tall' ? c.w * 1.04 : w * 0.86, ((limit - py) / 0.92) * 1.4);
      panel = { x: (w - pw) / 2, y: py, w: pw, h: pw / 1.4 };
    }
    // highlighted region: the middle card of the window pattern's card row
    const bar = Math.max(14, panel.h * 0.1);
    const pad = panel.w * 0.07;
    const cardsY = bar + pad * 0.8 + panel.h * 0.22;
    const cw = (panel.w - pad * 2 - pad) / 3;
    const hlIndex = ctx.fontAlt ? 2 : 1;
    const ring0 = { x: panel.x + pad + hlIndex * (cw + pad * 0.5), y: panel.y + cardsY, w: cw, h: Math.max(10, panel.h - cardsY - pad) };
    const g = s * 0.014;
    const ring = { x: ring0.x - g, y: ring0.y - g, w: ring0.w + g * 2, h: ring0.h + g * 2 };
    const cur = s * 0.07;
    const cx = ring.x + ring.w * 0.72;
    const cy = ring.y + ring.h * 0.38;

    const p = pill(ctx, textR.x, textR.y, 'New feature');
    const titleTop = p.box.y + p.box.h + s * 0.035;
    const st = stack(ctx, { x: textR.x, y: titleTop, w: textR.w, h: textR.y + textR.h - titleTop }, { label: false });
    return {
      tone: st0.dark ? 'dark' : 'light',
      layers: compact([
        bg('bg', w, h, st0.fill),
        pattern('grid', { x: 0, y: 0, w, h }, 'grid', [rgba(C.indigo, 0.09)], ctx.seed, { cell: Math.round(s / 13), fade: 'radial' }, { name: 'Grid' }),
        ellipse('panel-glow', { x: panel.x - panel.w * 0.2, y: panel.y - panel.h * 0.2, w: panel.w * 1.4, h: panel.h * 1.4 }, radial(0.5, 0.5, 0.5, rgba(C.blue, 0.55), rgba(C.blue, 0)), { name: 'Panel glow' }),
        pattern('panel', panel, 'window', [C.blue, C.blueLight], ctx.seed, { dark: true, layout: 'cards' }, { name: 'UI panel', shadow: { color: rgba(C.night, 0.8), blur: s * 0.05, x: 0, y: s * 0.02 } }),
        rect('dim', panel, rgba(C.night, 0.35), { name: 'Panel dim', radius: Math.min(panel.w, panel.h) * 0.05 }),
        ellipse('hl-glow', { x: ring.x - ring.w * 0.6, y: ring.y - ring.h * 0.4, w: ring.w * 2.2, h: ring.h * 1.8 }, radial(0.5, 0.5, 0.5, rgba(C.orange, 0.4), rgba(C.orange, 0)), { name: 'Highlight glow' }),
        rect('hl-fill', ring0, rgba(C.orange, 0.92), { name: 'Highlighted card', radius: Math.min(panel.w, panel.h) * 0.025 }),
        rect('hl-ring', ring, rgba(C.orange, 0), { name: 'Highlight ring', radius: Math.min(panel.w, panel.h) * 0.04, stroke: { color: C.orange, width: Math.max(3, s * 0.006) } }),
        ellipse('hl-dot', { x: ring.x + ring.w - s * 0.02, y: ring.y - s * 0.02, w: s * 0.04, h: s * 0.04 }, C.cream, { name: 'Notification dot', stroke: { color: C.orange, width: Math.max(3, s * 0.006) } }),
        poly('cursor', { x: cx, y: cy, w: cur * 0.72, h: cur }, [0, 0, 0, 0.82, 0.24, 0.64, 0.42, 1, 0.6, 0.92, 0.42, 0.58, 0.72, 0.58], {
          name: 'Cursor', fill: C.cream, stroke: { color: C.night, width: Math.max(2, s * 0.004) }, shadow: { color: rgba(C.night, 0.5), blur: s * 0.01, x: 0, y: s * 0.006 },
        }),
        ...p.layers,
        titleLayer(ctx, st.title, {
          color: st0.ink,
          font: ctx.fontAlt ? 'grotesk' : undefined,
          mode: ctx.fontAlt ? 'box' : 'serif',
          emphColor: ctx.fontAlt ? C.orange : ctx.accent,
          boxText: C.night,
          emphWeight: ctx.fontAlt ? 800 : 500,
          max: land ? 0.16 : 0.15,
          isolate: ctx.alt,
          valign: land ? 'middle' : 'top',
        }),
        subtitleLayer(ctx, st.sub, { color: st0.ink }),
      ]),
    };
  },
};

// ---------------------------------------------------------------- 37. Major Update

const majorUpdate: TemplateDef = {
  id: 'major-update',
  name: 'Major Update',
  category: 'Marketing',
  collections: ['product', 'devfoundy'],
  description: 'Echoing outlined UPDATE wordmarks fill the stage behind a high-contrast headline and a progress rule.',
  tags: ['update', 'product', 'outline', 'typographic', 'blue'],
  accents: [C.orange, C.blueLight, C.orangeSoft],
  defaultLogo: 'top-left',
  sample: 'Everything New In DevFoundy',
  sampleSubtitle: 'A faster, cleaner way to learn.',
  compose(ctx) {
    const { w, h, lc } = ctx;
    const s = Math.min(w, h);
    const c = ctx.content;
    const st0 = stage(ctx, linear(200, C.blue, C.band, C.indigoDeep), true);
    const rows = lc === 'landscape' ? 3 : lc === 'square' ? 4 : lc === 'portrait' ? 5 : 7;
    const rh = h / rows;
    const mid = (rows - 1) / 2;
    const font = ctx.fontAlt ? 'condensed' : 'sans';
    const outline = st0.dark ? C.cream : C.ink;
    const echoes: Layer[] = [];
    for (let i = 0; i < rows; i++) {
      const d = Math.abs(i - mid) / Math.max(1, mid);
      const hot = i === rows - 1;
      echoes.push(
        text(`echo-${i}`, { x: w * 0.02, y: i * rh, w: w * 0.96, h: rh }, 'UPDATE', {
          name: 'Outline wordmark',
          role: 'decor',
          font,
          weight: 900,
          maxSize: Math.round(rh * 1.05),
          minSize: Math.round(rh * 0.2),
          lineHeight: 0.86,
          tracking: font === 'condensed' ? 0.02 : -0.04,
          color: hot ? rgba(C.orange, 0.1) : 'rgba(0,0,0,0)',
          stroke: { color: hot ? rgba(C.orange, 0.55) : rgba(outline, 0.1 + 0.18 * (1 - d)), width: Math.max(1.5, s * 0.003) },
          align: 'center',
          valign: 'middle',
          maxLines: 1,
        }),
      );
    }
    const land = lc === 'landscape';
    const region: Box = land
      ? { x: c.x + c.w * (ctx.alt ? 0 : 0.07), y: c.y + c.h * 0.06, w: c.w * (ctx.alt ? 0.8 : 0.86), h: c.h * 0.82 }
      : { x: c.x, y: c.y + c.h * 0.08, w: c.w, h: c.h * 0.8 };
    const st = stack(ctx, region);
    const labelSize = Math.round(s * 0.026);
    const labelText = (ctx.label || 'Major update').toUpperCase();
    const labelW = monoWidth(labelText, labelSize) + labelSize * 3;
    const center = !ctx.alt;
    const barW = Math.min(c.w * 0.5, s * 0.5);
    const barH = Math.max(4, s * 0.012);
    const barBox = clearLogo(ctx, { x: center ? w / 2 - barW / 2 : c.x, y: c.y + c.h - barH, w: barW, h: barH });
    return {
      tone: st0.dark ? 'dark' : 'light',
      layers: compact([
        bg('bg', w, h, st0.fill),
        ellipse('glow', { x: w / 2 - s * 0.7, y: h / 2 - s * 0.55, w: s * 1.4, h: s * 1.1 }, radial(0.5, 0.5, 0.5, rgba(C.indigo, 0.35), rgba(C.indigo, 0)), { name: 'Glow' }),
        ...echoes,
        rect('shade', { x: 0, y: h * 0.2, w, h: h * 0.6 }, radial(0.5, 0.5, 0.6, rgba(C.night, st0.dark ? 0.45 : 0), rgba(C.night, 0)), { name: 'Title shade' }),
        ...labelLayers(ctx, center ? w / 2 - labelW / 2 : st.title.x, st.labelY, 'Major update', { color: st0.ink, star: C.orange, w: labelW }),
        titleLayer(ctx, st.title, {
          color: st0.ink,
          align: center ? 'center' : 'left',
          font: ctx.fontAlt ? 'condensed' : undefined,
          uppercase: ctx.fontAlt,
          tracking: ctx.fontAlt ? 0 : undefined,
          lineHeight: ctx.fontAlt ? 0.92 : undefined,
          mode: ctx.fontAlt ? 'color' : 'serif',
          emphColor: ctx.accent,
          emphWeight: ctx.fontAlt ? 800 : 500,
          max: (land ? 0.19 : 0.17) * (ctx.fontAlt ? 1.3 : 1),
          isolate: ctx.alt,
          emphScale: ctx.alt ? 1.15 : 1,
          shadow: { color: rgba(C.night, 0.55), blur: s * 0.03, x: 0, y: s * 0.008 },
        }),
        subtitleLayer(ctx, st.sub, { align: center ? 'center' : 'left', color: st0.ink }),
        rect('progress-track', barBox, rgba(outline, 0.18), { name: 'Progress track', radius: barH / 2 }),
        rect('progress', { ...barBox, w: barBox.w * (0.62 + ctx.rng() * 0.2) }, C.orange, { name: 'Progress', radius: barH / 2, shadow: { color: rgba(C.orange, 0.6), blur: s * 0.02, x: 0, y: 0 } }),
      ]),
    };
  },
};

// ---------------------------------------------------------------- 38. Premium Minimalist

const premiumMinimalist: TemplateDef = {
  id: 'premium-minimalist',
  name: 'Premium Minimalist',
  category: 'Marketing',
  collections: ['product', 'devfoundy'],
  description: 'Night stage, medium-weight headline with open tracking, one thin orange line and a lot of air.',
  tags: ['minimal', 'premium', 'dark', 'editorial', 'quiet'],
  accents: [C.orangeSoft, C.blueLight, C.cream],
  defaultLogo: 'bottom-right',
  sample: 'Designed For Focus',
  sampleSubtitle: 'Less noise. More learning.',
  compose(ctx) {
    const { w, h, lc } = ctx;
    const s = Math.min(w, h);
    const c = ctx.content;
    const st0 = stage(ctx, C.night, true);
    const land = lc === 'landscape';
    const center = ctx.alt;
    const lineW = s * 0.14;
    const lineH = Math.max(2, s * 0.0035);
    const lineY = land ? c.y + c.h * 0.36 : lc === 'tall' ? c.y + c.h * 0.3 : c.y + c.h * 0.4;
    const tw = land ? c.w * (center ? 0.8 : 0.64) : c.w * (center ? 1 : 0.9);
    const tx = center ? c.x + (c.w - tw) / 2 : c.x;
    const subH = ctx.subtitle ? s * 0.1 : 0;
    const titleBox = { x: tx, y: lineY + s * 0.05, w: tw, h: c.y + c.h - (lineY + s * 0.05) - subH - s * 0.02 };
    const subBox = { x: tx, y: c.y + c.h - subH, w: tw, h: subH };
    const labelSize = Math.round(s * 0.022);
    const labelText = (ctx.label || 'DevFoundy').toUpperCase();
    const labelW = monoWidth(labelText, labelSize) + labelSize * 3;
    return {
      tone: st0.dark ? 'dark' : 'light',
      layers: compact([
        bg('bg', w, h, st0.fill),
        ellipse('light', { x: center ? w / 2 - s * 0.8 : w - s * 1.0, y: -s * 0.9, w: s * 1.6, h: s * 1.4 }, radial(0.5, 0.5, 0.5, rgba(C.indigo, st0.dark ? 0.12 : 0.08), rgba(C.indigo, 0)), { name: 'Soft light' }),
        pattern('grain', { x: 0, y: 0, w, h }, 'noise', [st0.dark ? C.cream : C.ink], ctx.seed, { density: 0.04, alpha: 0.18 }, { name: 'Grain' }),
        ...labelLayers(ctx, center ? w / 2 - labelW / 2 : c.x, c.y, 'DevFoundy', { color: st0.ink, star: C.orange, size: 0.022, w: center ? labelW : c.w * 0.6 }),
        rect('line', clearLogo(ctx, { x: center ? w / 2 - lineW / 2 : tx, y: lineY, w: lineW, h: lineH }), C.orange, { name: 'Orange line' }),
        titleLayer(ctx, titleBox, {
          color: st0.ink,
          align: center ? 'center' : 'left',
          valign: 'top',
          weight: ctx.fontAlt ? 600 : 500,
          font: ctx.fontAlt ? 'grotesk' : undefined,
          tracking: ctx.fontAlt ? 0.01 : 0.005,
          lineHeight: 1.1,
          mode: ctx.fontAlt ? 'color' : 'serif',
          emphColor: ctx.accent,
          emphWeight: ctx.fontAlt ? 600 : 400,
          emphItalic: !ctx.fontAlt,
          max: land ? 0.13 : lc === 'tall' ? 0.12 : 0.1,
          min: 0.04,
          isolate: ctx.alt,
        }),
        subtitleLayer(ctx, subBox, { color: st0.ink, opacity: 0.6, weight: 400, size: 0.032, align: center ? 'center' : 'left', tracking: 0.01, valign: 'bottom' }),
      ]),
    };
  },
};

// ---------------------------------------------------------------- 39. Bold Typography

const boldTypography: TemplateDef = {
  id: 'bold-typography',
  name: 'Bold Typography',
  category: 'Marketing',
  collections: ['product', 'devfoundy'],
  description: 'Full-bleed orange or cream with an uppercase headline that fills the frame. The type is the design.',
  tags: ['typographic', 'bold', 'orange', 'poster', 'uppercase'],
  accents: [C.blue, C.band, C.night],
  defaultLogo: 'bottom-right',
  sample: 'Learn To Code From Zero',
  sampleSubtitle: 'Start today.',
  compose(ctx) {
    const { w, h, lc } = ctx;
    const s = Math.min(w, h);
    const c = ctx.content;
    const cream = ctx.alt;
    const st0 = stage(ctx, cream ? C.cream : C.orange, false);
    const land = lc === 'landscape';
    const condensed = !ctx.fontAlt;
    const ink = st0.dark ? C.cream : C.night;
    const labelSize = 0.024;
    const st = stack(ctx, { x: c.x, y: c.y, w: c.w, h: c.h }, { gap: s * 0.02 });
    const ruleY = st.labelY + s * 0.05;
    const star = s * (land ? 0.62 : 0.7);
    return {
      tone: st0.dark ? 'dark' : 'light',
      layers: compact([
        bg('bg', w, h, st0.fill),
        pattern('mark', { x: w - star * 0.62, y: -star * 0.38, w: star, h: star }, 'asterisk', [rgba(cream ? C.orange : C.night, cream ? 0.14 : 0.08)], 1, { spin: ctx.alt ? 0 : 22.5 }, { name: 'Ghost asterisk' }),
        ...labelLayers(ctx, c.x, st.labelY, 'DevFoundy', { color: ink, star: cream ? C.orange : C.night, size: labelSize }),
        rect('rule', ctx.avoidLogo({ x: c.x, y: ruleY, w: c.w * (land ? 0.3 : 0.4), h: Math.max(3, s * 0.006) }), ink, { name: 'Rule' }),
        titleLayer(ctx, avoidWide(ctx, { x: st.title.x, y: st.title.y + s * 0.03, w: st.title.w, h: st.title.h - s * 0.03 }, 0.04), {
          color: ink,
          font: condensed ? 'condensed' : 'sans',
          weight: 800,
          uppercase: true,
          tracking: condensed ? 0.005 : -0.05,
          lineHeight: condensed ? 0.9 : 0.92,
          align: ctx.alt ? 'center' : 'left',
          valign: land ? 'middle' : 'bottom',
          mode: ctx.variant % 5 === 3 ? 'box' : 'color',
          emphColor: ctx.accent,
          boxText: cream ? C.cream : C.orange,
          max: land ? 0.36 : lc === 'tall' ? 0.3 : 0.32,
          min: 0.06,
          maxLines: 6,
        }),
        subtitleLayer(ctx, avoidWide(ctx, st.sub, 0.04), { color: ink, opacity: 0.85, font: 'mono', weight: 600, uppercase: true, tracking: 0.12, size: 0.03 }),
      ]),
    };
  },
};

// ---------------------------------------------------------------- 40. Breaking Technology News

const breakingNews: TemplateDef = {
  id: 'breaking-technology-news',
  name: 'Breaking Technology News',
  category: 'Marketing',
  collections: ['devfoundy', 'product'],
  description: 'Newsroom lower-third: BREAKING tag, headline band over a dark gridded stage and a scrolling ticker.',
  tags: ['news', 'breaking', 'ticker', 'lower-third', 'dark'],
  accents: [C.orange, C.orangeSoft, C.blueLight],
  defaultLogo: 'top-left',
  sample: 'The Biggest Shift In How We Write Code',
  sampleSubtitle: 'What it means for developers.',
  compose(ctx) {
    const { w, h, lc } = ctx;
    const s = Math.min(w, h);
    const c = ctx.content;
    const st0 = stage(ctx, linear(180, C.night, '#100f1c', C.indigoDeep), true);
    const tall = lc === 'tall';
    const land = lc === 'landscape';
    const tH = Math.round(s * 0.085);
    const tickerY = tall ? c.y - tH * 0.3 : h - tH;
    const bandBottom = tall ? c.y + c.h : h - tH - s * 0.035;
    const bandShare = land ? 0.44 : lc === 'square' ? 0.46 : lc === 'portrait' ? 0.44 : 0.46;
    const bandH = (tall ? c.h : h) * bandShare;
    const bandY = bandBottom - bandH;
    const full = ctx.alt;
    const band = { x: 0, y: bandY, w: full ? w : land ? w * 0.86 : w * 0.94, h: bandH };
    const tagSize = Math.round(s * 0.03);
    const tagText = (ctx.label || 'Breaking').toUpperCase();
    const tagW = monoWidth(tagText, tagSize) + tagSize * 2.4;
    const tagH = tagSize * 2.2;
    const tag = { x: c.x, y: bandY - tagH * 0.55, w: tagW, h: tagH };
    const pad = s * 0.03;
    const inner = { x: c.x + s * 0.03, y: bandY + tagH * 0.6, w: band.w - c.x - s * 0.03 - (full ? c.x : s * 0.05), h: bandH - tagH * 0.6 - pad * 0.6 };
    const st = stack(ctx, inner, { label: false, gap: s * 0.012 });
    const ringsC = { x: full ? c.x - s * 0.1 : w - s * 0.75, y: (tall ? c.y + tH : 0) - s * 0.15, w: s * 0.9, h: s * 0.9 };
    return {
      tone: st0.dark ? 'dark' : 'light',
      layers: compact([
        bg('bg', w, h, st0.fill),
        pattern('floor', { x: 0, y: h * 0.25, w, h: h * 0.75 }, 'perspectiveGrid', [rgba(C.indigo, 0.35), rgba(C.night, 0.95)], ctx.seed, { horizon: 0.05, lines: 18, glow: false }, { name: 'Horizon grid' }),
        pattern('grid', { x: 0, y: 0, w, h }, 'grid', [rgba(C.indigo, 0.08)], ctx.seed, { cell: Math.round(s / 16), fade: 'radial' }, { name: 'Grid' }),
        pattern('rings', ringsC, 'rings', [C.orange, C.blueLight], ctx.seed, { count: 6, line: Math.max(1.5, s * 0.0025) }, { name: 'Broadcast rings', opacity: 0.7 }),
        pattern('streaks', { x: 0, y: 0, w, h: bandY + bandH * 0.3 }, 'streaks', [C.orange, C.indigo], ctx.seed, { count: 7, angle: -10, thickness: s * 0.006 }, { name: 'Light streaks', opacity: 0.55 }),
        pattern('scan', { x: 0, y: 0, w, h }, 'scanlines', [C.night], 1, { gap: Math.max(3, Math.round(s / 220)), alpha: 0.2 }, { name: 'Scanlines' }),
        pattern('vignette', { x: 0, y: 0, w, h }, 'vignette', [C.night], 1, { strength: 0.6 }, { name: 'Vignette' }),
        rect('band', band, linear(0, rgba(C.night, 0.94), rgba(C.night2, 0.9)), { name: 'Lower-third band', shadow: { color: rgba(C.night, 0.6), blur: s * 0.04, x: 0, y: s * 0.01 } }),
        rect('band-edge', { x: 0, y: bandY, w: band.w, h: Math.max(3, s * 0.006) }, C.orange, { name: 'Band edge' }),
        rect('band-stripe', { x: c.x, y: bandY + tagH * 0.75, w: Math.max(4, s * 0.008), h: bandH - tagH * 0.75 - pad * 0.8 }, ctx.accent, { name: 'Band stripe' }),
        pattern('ticker', { x: 0, y: tickerY, w, h: tH }, 'ticker', [C.night, C.cream], 1, { text: 'TECHNOLOGY  •  DEVFOUNDY  •  BREAKING  •  ', offset: 0.1 + ctx.rng() * 0.6 }, { name: 'Ticker' }),
        rect('ticker-cap', { x: 0, y: tickerY, w: c.x * 0.6, h: tH }, C.orange, { name: 'Ticker cap' }),
        rect('tag', tag, C.orange, { name: 'Breaking tag', shadow: { color: C.night, blur: 0, x: Math.max(3, tagSize * 0.2), y: Math.max(3, tagSize * 0.2) } }),
        text('label', { x: tag.x + tagSize * 0.6, y: tag.y, w: tag.w - tagSize * 1.2, h: tag.h }, tagText, {
          name: 'Label', role: 'label', font: 'mono', weight: 800, maxSize: tagSize, minSize: Math.round(tagSize * 0.6), tracking: 0.16, color: C.night, align: 'center', valign: 'middle', maxLines: 1,
        }),
        titleLayer(ctx, { ...st.title, x: st.title.x + s * 0.01, w: st.title.w - s * 0.01 }, {
          color: st0.ink,
          font: ctx.fontAlt ? 'condensed' : undefined,
          uppercase: ctx.fontAlt,
          tracking: ctx.fontAlt ? 0.005 : undefined,
          lineHeight: ctx.fontAlt ? 0.95 : 1.02,
          mode: 'color',
          emphColor: ctx.accent,
          max: (land ? 0.13 : tall ? 0.16 : 0.12) * (ctx.fontAlt ? 1.4 : 1),
          min: 0.04,
        }),
        subtitleLayer(ctx, { ...st.sub, x: st.sub.x + s * 0.01 }, { color: st0.ink, size: 0.034, maxLines: 1 }),
        line('ticker-line', { x: 0, y: tickerY - 1, w, h: 2 }, [0, 0, 1, 0], C.orange, Math.max(2, s * 0.004), { name: 'Ticker rule' }),
      ]),
    };
  },
};

export const templates: TemplateDef[] = [
  productAnnouncement,
  newCourseLaunch,
  devfoundyAcademy,
  featureAnnouncement,
  majorUpdate,
  premiumMinimalist,
  boldTypography,
  breakingNews,
];
