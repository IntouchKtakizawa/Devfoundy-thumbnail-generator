import { C } from '../../brand/tokens';
import { bg, ellipse, line, linear, pattern, poly, radial, rect, text } from '../../core/kit';
import { rgba } from '../../core/util';
import { compact, fit, inset, labelLayers, stack, subtitleLayer, titleLayer } from '../helpers';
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
      : { x: ctx.content.x, y: ctx.content.y + s * 0.08, w: ctx.content.w, h: lc === 'tall' ? h * 0.36 : h * 0.44 };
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

/** 18. Cinematic Dark — letterboxed film frame, wide-tracked uppercase title, vignette and a single light streak. */
const cinematicDark: TemplateDef = {
  id: 'cinematic-dark',
  name: 'Cinematic Dark',
  category: 'Cinematic',
  collections: ['devfoundy'],
  description: 'Letterbox bars, a lone light streak and a wide-tracked uppercase title, like a film title card.',
  tags: ['film', 'letterbox', 'uppercase', 'dark', 'minimal'],
  accents: [C.orange, C.blueLight, C.orangeSoft],
  defaultLogo: 'bottom-right',
  sample: 'The Future of Software Engineering',
  compose(ctx) {
    const { w, h, lc } = ctx;
    const s = Math.min(w, h);
    const bar = lc === 'tall' ? h * 0.06 : h * 0.1;
    const inner = { x: 0, y: bar, w, h: h - bar * 2 };
    const centred = !ctx.alt;
    const region = centred
      ? inset({ x: ctx.content.x, y: Math.max(ctx.content.y, bar + s * 0.04), w: ctx.content.w, h: Math.min(ctx.content.h, h - bar * 2 - s * 0.08) }, ctx.content.w * (lc === 'landscape' ? 0.08 : 0), s * 0.06)
      : { x: ctx.content.x, y: h * (lc === 'tall' ? 0.44 : 0.4), w: ctx.content.w * (lc === 'landscape' ? 0.72 : 1), h: h * (lc === 'tall' ? 0.32 : 0.46) - bar };
    const st = stack(ctx, region);
    return {
      tone: 'dark',
      layers: compact([
        bg('bg', w, h, ctx.background ?? '#050507'),
        rect('frame', inner, linear(180, '#0b0b10', '#151321', '#0b0b10'), { name: 'Frame', role: 'background' }),
        ellipse('haze', { x: w * 0.1, y: inner.y + inner.h * 0.15, w: w * 0.8, h: inner.h * 0.7 }, radial(0.5, 0.5, 0.5, rgba(ctx.accent, 0.16), rgba(ctx.accent, 0)), { name: 'Haze' }),
        pattern('streak', { x: 0, y: inner.y, w, h: inner.h }, 'streaks', [ctx.accent, C.cream], ctx.seed, { count: 2, angle: ctx.alt ? -8 : 0, thickness: s * 0.006 }, { name: 'Light streak', opacity: 0.75 }),
        pattern('dust', { x: 0, y: inner.y, w, h: inner.h }, 'particles', [C.cream], ctx.seed + 3, { count: Math.round((w * h) / 14000), size: s * 0.0022 }, { opacity: 0.4, name: 'Dust' }),
        pattern('grain', { x: 0, y: 0, w, h }, 'noise', ['#ffffff'], ctx.seed, { density: 0.05, alpha: 0.35 }, { name: 'Film grain', opacity: 0.5 }),
        pattern('vignette', { x: 0, y: 0, w, h }, 'vignette', ['#000000'], 1, { strength: 0.85, inner: 0.25 }, { name: 'Vignette' }),
        rect('bar-top', { x: 0, y: 0, w, h: bar }, '#000000', { name: 'Letterbox top' }),
        rect('bar-bottom', { x: 0, y: h - bar, w, h: bar }, '#000000', { name: 'Letterbox bottom' }),
        ...labelLayers(ctx, st.title.x, st.labelY, 'DevFoundy presents', { align: centred ? 'center' : 'left', w: st.title.w, color: rgba(C.cream, 0.8) as string }),
        titleLayer(ctx, st.title, {
          uppercase: true,
          weight: ctx.fontAlt ? 500 : 700,
          tracking: ctx.fontAlt ? 0.12 : 0.06,
          lineHeight: 1.12,
          align: centred ? 'center' : 'left',
          max: 0.15,
          min: 0.04,
          mode: ctx.fontAlt ? 'serif' : 'color',
          emphFont: ctx.fontAlt ? 'serif' : undefined,
          emphItalic: ctx.fontAlt ? true : undefined,
        }),
        subtitleLayer(ctx, st.sub, { align: centred ? 'center' : 'left', opacity: 0.7, font: 'serif', italic: true, weight: 400 }),
      ]),
    };
  },
};

/** 19. Epic Technology — huge condensed type over a glowing horizon floor and a top spotlight. */
const epicTechnology: TemplateDef = {
  id: 'epic-technology',
  name: 'Epic Technology',
  category: 'Cinematic',
  collections: ['devfoundy'],
  description: 'Massive condensed headline standing on a glowing horizon grid, lit from above.',
  tags: ['epic', 'condensed', 'grid', 'horizon', 'blockbuster'],
  accents: [C.orange, C.blueLight, C.orangeSoft],
  defaultLogo: 'top-left',
  sample: 'The Rise of Quantum Computers',
  compose(ctx) {
    const { w, h, lc } = ctx;
    const s = Math.min(w, h);
    const horizon = lc === 'tall' ? 0.62 : lc === 'landscape' ? 0.6 : 0.64;
    const titleH = lc === 'landscape' ? h * 0.5 : lc === 'tall' ? h * 0.3 : h * 0.4;
    const ty = h * horizon - titleH - s * 0.01;
    const region = { x: ctx.content.x, y: Math.max(ctx.content.y + s * 0.07, ty), w: ctx.content.w, h: Math.min(titleH, h * horizon - Math.max(ctx.content.y + s * 0.07, ty)) };
    const sub = { x: ctx.content.x, y: h * horizon + s * 0.05, w: ctx.content.w, h: s * 0.12 };
    return {
      tone: 'dark',
      layers: compact([
        bg('bg', w, h, ctx.background ?? linear(180, '#06060a', '#141233', '#2a1220')),
        ellipse('sun', { x: w / 2 - s * 0.6, y: h * horizon - s * 0.6, w: s * 1.2, h: s * 1.2 }, radial(0.5, 0.5, 0.5, rgba(ctx.accent, 0.55), rgba(ctx.accent, 0)), { name: 'Horizon glow' }),
        pattern('spot', { x: 0, y: 0, w, h: h * horizon }, 'spotlight', [C.cream, ctx.accent], 1, { x: 0.5, y: -0.1, spread: 0.45, strength: 0.28 }, { name: 'Spotlight' }),
        pattern('floor', { x: 0, y: h * horizon, w, h: h * (1 - horizon) }, 'perspectiveGrid', [ctx.alt ? C.blueLight : ctx.accent, 'rgba(6,6,10,0.95)'], 1, { horizon: 0, lines: 18, glow: true, line: Math.max(1.5, s * 0.002) }, { name: 'Horizon grid' }),
        rect('horizon', { x: 0, y: h * horizon - 1, w, h: Math.max(2, s * 0.004) }, linear(90, rgba(ctx.accent, 0), ctx.accent, rgba(ctx.accent, 0)), { name: 'Horizon line', shadow: { color: ctx.accent, blur: s * 0.03, x: 0, y: 0 } }),
        pattern('streaks', { x: 0, y: 0, w, h: h * horizon }, 'streaks', [ctx.accent, C.blueLight], ctx.seed, { count: 5, angle: -14, thickness: s * 0.004 }, { opacity: 0.5, name: 'Streaks' }),
        titleLayer(ctx, region, {
          font: ctx.fontAlt ? 'sans' : 'condensed',
          weight: ctx.fontAlt ? 800 : 400,
          uppercase: true,
          tracking: ctx.fontAlt ? -0.03 : 0.01,
          lineHeight: ctx.fontAlt ? 0.98 : 0.92,
          align: 'center',
          valign: 'bottom',
          max: lc === 'landscape' ? 0.34 : 0.24,
          min: 0.06,
          isolate: ctx.alt,
          emphScale: ctx.alt ? 1.15 : 1,
          shadow: { color: 'rgba(0,0,0,0.6)', blur: s * 0.03, x: 0, y: s * 0.01 },
        }),
        subtitleLayer(ctx, sub, { align: 'center', font: 'mono', uppercase: true, tracking: 0.18, weight: 600, size: 0.026 }),
      ]),
    };
  },
};

/** 20. Dramatic Spotlight — one hard spotlight cone onto the title on a black stage. */
const dramaticSpotlight: TemplateDef = {
  id: 'dramatic-spotlight',
  name: 'Dramatic Spotlight',
  category: 'Cinematic',
  collections: ['devfoundy', 'educational'],
  description: 'A single spotlight cuts through darkness and lands on the headline.',
  tags: ['spotlight', 'stage', 'dramatic', 'serif'],
  accents: [C.orangeSoft, C.blueLight, C.orange],
  defaultLogo: 'top-right',
  sample: 'Why Bugs Are Called Bugs',
  compose(ctx) {
    const { w, h, lc } = ctx;
    const s = Math.min(w, h);
    const side = ctx.alt && lc === 'landscape';
    const cx = side ? 0.3 : 0.5;
    const region = side
      ? { x: ctx.content.x, y: h * 0.32, w: w * 0.55, h: h * 0.5 }
      : { x: ctx.content.x, y: lc === 'tall' ? h * 0.36 : h * 0.34, w: ctx.content.w, h: lc === 'tall' ? h * 0.3 : h * 0.44 };
    const st = stack(ctx, region, { label: false });
    return {
      tone: 'dark',
      layers: compact([
        bg('bg', w, h, ctx.background ?? '#040406'),
        pattern('beam', { x: 0, y: 0, w, h }, 'spotlight', [C.cream, ctx.accent], 1, { x: cx, y: -0.08, spread: side ? 0.32 : 0.38, strength: 0.5 }, { name: 'Spotlight beam' }),
        ellipse('pool', { x: w * cx - s * 0.55, y: h * 0.78, w: s * 1.1, h: s * 0.22 }, radial(0.5, 0.5, 0.5, rgba(C.cream, 0.22), rgba(C.cream, 0)), { name: 'Light pool' }),
        pattern('motes', { x: w * cx - s * 0.4, y: 0, w: s * 0.8, h: h * 0.85 }, 'particles', [C.cream], ctx.seed, { count: 60, size: s * 0.0025 }, { opacity: 0.5, name: 'Dust in the beam' }),
        pattern('vignette', { x: 0, y: 0, w, h }, 'vignette', ['#000000'], 1, { strength: 0.9, inner: 0.2 }, { name: 'Vignette' }),
        text('kicker', { x: region.x, y: region.y - s * 0.07, w: region.w, h: s * 0.05 }, ctx.label || '— a DevFoundy story —', {
          name: 'Kicker',
          font: 'serif',
          italic: true,
          weight: 400,
          maxSize: Math.round(s * 0.032),
          minSize: 12,
          color: rgba(C.cream, 0.7),
          align: side ? 'left' : 'center',
          valign: 'bottom',
          tracking: 0,
          maxLines: 1,
        }),
        titleLayer(ctx, st.title, {
          align: side ? 'left' : 'center',
          max: 0.17,
          mode: ctx.fontAlt ? 'outline' : 'serif',
          emphColor: ctx.accent,
          emphWeight: ctx.fontAlt ? 800 : 500,
          shadow: { color: 'rgba(0,0,0,0.7)', blur: s * 0.04, x: 0, y: s * 0.01 },
        }),
        subtitleLayer(ctx, st.sub, { align: side ? 'left' : 'center', opacity: 0.75 }),
      ]),
    };
  },
};

/** 21. High Contrast Trailer — black and cream with an orange diagonal slash and boxed keyword. */
const highContrastTrailer: TemplateDef = {
  id: 'high-contrast-trailer',
  name: 'High Contrast Trailer',
  category: 'Cinematic',
  collections: ['devfoundy', 'product'],
  description: 'Trailer energy: diagonal orange slash, condensed caps and a keyword knocked out of a solid box.',
  tags: ['trailer', 'bold', 'condensed', 'slash', 'contrast'],
  accents: [C.orange, C.cream, C.blueLight],
  defaultLogo: 'top-right',
  sample: 'How Hackers Break Passwords',
  compose(ctx) {
    const { w, h, lc } = ctx;
    const s = Math.min(w, h);
    const land = lc === 'landscape';
    const slash = ctx.alt ? [0, 0.62, 1, 0.38, 1, 0.58, 0, 0.82] : [0, 0.7, 1, 0.3, 1, 0.48, 0, 0.88];
    const region = land
      ? { x: ctx.content.x, y: ctx.content.y + s * 0.05, w: ctx.content.w * 0.78, h: ctx.content.h * 0.82 }
      : { x: ctx.content.x, y: ctx.content.y + s * 0.08, w: ctx.content.w, h: ctx.content.h * (lc === 'tall' ? 0.5 : 0.62) };
    const st = stack(ctx, region);
    const boxColor = ctx.accent === C.cream ? C.cream : ctx.accent;
    return {
      tone: 'dark',
      layers: compact([
        bg('bg', w, h, ctx.background ?? '#000000'),
        pattern('stripes', { x: 0, y: 0, w, h }, 'stripes', [rgba(C.cream, 0.035)], 1, { gap: s * 0.035, line: s * 0.008 }, { name: 'Stripes' }),
        poly('slash', { x: 0, y: 0, w, h }, slash, { name: 'Slash', fill: linear(90, C.orange, '#d8452a') }),
        poly('slash-edge', { x: 0, y: 0, w, h }, [slash[0], slash[1] - 0.025, slash[2], slash[3] - 0.025, slash[2], slash[3] - 0.012, slash[0], slash[1] - 0.012], { name: 'Slash edge', fill: C.cream, opacity: 0.85 }),
        pattern('scan', { x: 0, y: 0, w, h }, 'scanlines', ['#000000'], 1, { gap: Math.max(3, s * 0.005), alpha: 0.25 }, { name: 'Scanlines' }),
        rect('shade', { x: 0, y: 0, w, h }, land ? linear(90, rgba('#000000', 0.82), rgba('#000000', 0.1)) : linear(180, rgba('#000000', 0.85), rgba('#000000', 0.05)), { name: 'Shade' }),
        ...labelLayers(ctx, st.title.x, st.labelY, 'Coming up'),
        titleLayer(ctx, st.title, {
          font: ctx.fontAlt ? 'sans' : 'condensed',
          weight: ctx.fontAlt ? 800 : 400,
          uppercase: true,
          tracking: ctx.fontAlt ? -0.03 : 0.015,
          lineHeight: ctx.fontAlt ? 1 : 0.95,
          max: land ? 0.24 : 0.2,
          min: 0.05,
          mode: 'box',
          emphColor: boxColor,
          boxText: '#000000',
          valign: 'top',
        }),
        subtitleLayer(ctx, st.sub, { font: 'mono', uppercase: true, tracking: 0.16, weight: 600, size: 0.026 }),
      ]),
    };
  },
};

/** 22. Atmospheric Gradient — soft mesh-gradient atmosphere with the title on a frosted glass panel. */
const atmosphericGradient: TemplateDef = {
  id: 'atmospheric-gradient',
  name: 'Atmospheric Gradient',
  category: 'Cinematic',
  collections: ['devfoundy', 'educational'],
  description: 'Glowing gradient atmosphere and a frosted glass panel carrying the headline.',
  tags: ['gradient', 'glass', 'soft', 'atmosphere'],
  accents: [C.orangeSoft, C.blueLight, C.cream],
  defaultLogo: 'bottom-left',
  sample: 'How The Internet Crosses Oceans',
  compose(ctx) {
    const { w, h, lc } = ctx;
    const s = Math.min(w, h);
    const panel =
      lc === 'landscape'
        ? { x: ctx.alt ? w * 0.36 : ctx.content.x, y: h * 0.16, w: w * 0.58, h: h * 0.62 }
        : lc === 'tall'
          ? { x: ctx.content.x, y: h * 0.3, w: ctx.content.w, h: h * 0.38 }
          : { x: ctx.content.x, y: h * 0.2, w: ctx.content.w, h: h * 0.56 };
    const pad = s * 0.05;
    const st = stack(ctx, inset(panel, pad));
    return {
      tone: 'dark',
      layers: compact([
        bg('bg', w, h, ctx.background ?? C.night),
        pattern('mesh', { x: 0, y: 0, w, h }, 'mesh', [C.blue, C.orange, C.indigo, C.band], ctx.seed, { blobs: 5, strength: 0.85 }, { name: 'Gradient mesh' }),
        pattern('mesh2', { x: 0, y: 0, w, h }, 'mesh', [C.night, C.indigoDeep], ctx.seed + 9, { blobs: 2, strength: 0.7, blend: 'source-over' }, { name: 'Depth' }),
        ellipse('orb', { x: lc === 'landscape' ? (ctx.alt ? w * 0.04 : w * 0.66) : w * 0.55, y: lc === 'landscape' ? h * 0.08 : h * 0.06, w: s * 0.5, h: s * 0.5 }, radial(0.35, 0.35, 0.65, '#ffd2bd', C.orange, rgba(C.orange, 0)), { name: 'Orb', opacity: 0.9 }),
        pattern('grain', { x: 0, y: 0, w, h }, 'noise', ['#ffffff'], ctx.seed, { density: 0.08, alpha: 0.4 }, { name: 'Grain', opacity: 0.45 }),
        pattern('panel', panel, 'glass', ['#ffffff'], 1, { alpha: 0.12, radius: s * 0.035, border: Math.max(1.5, s * 0.002) }, { name: 'Glass panel', shadow: { color: 'rgba(0,0,0,0.35)', blur: s * 0.06, x: 0, y: s * 0.02 } }),
        ...labelLayers(ctx, st.title.x, st.labelY, 'Deep dive', { color: rgba(C.cream, 0.85) as string, w: st.title.w }),
        titleLayer(ctx, st.title, { max: 0.15, mode: ctx.fontAlt ? 'color' : 'serif', emphColor: ctx.accent, emphWeight: ctx.fontAlt ? 800 : 500, isolate: ctx.alt }),
        subtitleLayer(ctx, st.sub, { opacity: 0.85 }),
      ]),
    };
  },
};

/** 23. Documentary — muted film look, contour map texture, serif lower-third with timecode-style mono label. */
const documentary: TemplateDef = {
  id: 'documentary',
  name: 'Documentary',
  category: 'Cinematic',
  collections: ['devfoundy', 'educational'],
  description: 'Muted documentary frame: contour-map texture, scanlines and a serif lower-third title.',
  tags: ['documentary', 'serif', 'lower third', 'history', 'film'],
  accents: [C.orange, C.orangeSoft, C.blueLight],
  defaultLogo: 'top-left',
  sample: 'The Untold History of the First Computer Bug',
  compose(ctx) {
    const { w, h, lc } = ctx;
    const s = Math.min(w, h);
    const land = lc === 'landscape';
    const lowerTop = land ? h * 0.4 : lc === 'tall' ? h * 0.4 : h * 0.42;
    const region = { x: ctx.content.x + s * 0.035, y: lowerTop + s * 0.06, w: (land ? w * 0.72 : ctx.content.w) - s * 0.035, h: (land ? h - ctx.safe.bottom : h - ctx.safe.bottom - s * 0.02) - lowerTop - s * 0.06 };
    const st = stack(ctx, region, { label: false });
    return {
      tone: 'dark',
      layers: compact([
        bg('bg', w, h, ctx.background ?? linear(170, '#17161a', '#0e0d10')),
        pattern('topo', { x: 0, y: 0, w, h }, 'topo', [rgba(C.cream, 0.5), rgba(C.orangeSoft, 0.5)], ctx.seed, { count: 18, line: Math.max(1, s * 0.0016) }, { name: 'Contours', opacity: 0.35 }),
        pattern('grid', { x: 0, y: 0, w, h }, 'dots', [rgba(C.cream, 0.12)], 1, { step: s * 0.05, r: Math.max(1, s * 0.0016) }, { name: 'Survey dots' }),
        pattern('frame', inset({ x: 0, y: 0, w, h }, s * 0.035), 'frame', [rgba(C.cream, 0.55)], 1, { len: 0.06, line: Math.max(1.5, s * 0.002) }, { name: 'Viewfinder' }),
        rect('lower-band', { x: 0, y: lowerTop, w, h: h - lowerTop }, linear(180, rgba('#0a0a0c', 0), rgba('#0a0a0c', 0.92)), { name: 'Lower shade' }),
        rect('rule', { x: region.x - s * 0.035, y: region.y, w: Math.max(3, s * 0.006), h: Math.min(region.h, s * 0.3) }, ctx.accent, { name: 'Accent rule' }),
        text('timecode', ctx.avoidLogo({ x: region.x, y: lowerTop, w: region.w, h: s * 0.045 }), (ctx.label || 'Documentary').toUpperCase() + '   ●  REC', {
          name: 'Timecode',
          font: 'mono',
          weight: 600,
          maxSize: Math.round(s * 0.024),
          minSize: 10,
          tracking: 0.2,
          color: rgba(C.cream, 0.75),
          valign: 'middle',
          maxLines: 1,
          role: 'label',
        }),
        titleLayer(ctx, st.title, {
          font: ctx.fontAlt ? 'sans' : 'serif',
          weight: ctx.fontAlt ? 800 : 600,
          tracking: ctx.fontAlt ? -0.04 : -0.02,
          lineHeight: 1.05,
          max: 0.16,
          min: 0.04,
          valign: 'top',
          mode: ctx.fontAlt ? 'color' : 'color',
          emphColor: ctx.accent,
          emphItalic: !ctx.fontAlt,
          isolate: ctx.alt,
        }),
        subtitleLayer(ctx, st.sub, { opacity: 0.75, font: 'serif', italic: true, weight: 400 }),
        pattern('scan', { x: 0, y: 0, w, h }, 'scanlines', ['#000000'], 1, { gap: Math.max(3, s * 0.004), alpha: 0.12 }, { name: 'Scanlines' }),
      ]),
    };
  },
};

/** 24. Product Reveal — a glowing device card rises on a dark stage with reflection; title above. */
const productReveal: TemplateDef = {
  id: 'product-reveal',
  name: 'Product Reveal',
  category: 'Cinematic',
  collections: ['product', 'devfoundy'],
  description: 'Dark stage reveal: a lit product card with halo and floor reflection beneath the headline.',
  tags: ['product', 'reveal', 'device', 'stage', 'launch'],
  accents: [C.orange, C.blueLight, C.orangeSoft],
  defaultLogo: 'top-left',
  sample: 'Meet DevFoundy Studio',
  compose(ctx) {
    const { w, h, lc } = ctx;
    const s = Math.min(w, h);
    const land = lc === 'landscape';
    const titleRegion = land
      ? ctx.alt
        ? { x: ctx.content.x, y: ctx.content.y + s * 0.08, w: w * 0.46, h: ctx.content.h - s * 0.08 }
        : { x: ctx.content.x + w * 0.04, y: ctx.content.y + s * 0.02, w: ctx.content.w - w * 0.08, h: h * 0.36 }
      : { x: ctx.content.x, y: ctx.content.y + s * 0.07, w: ctx.content.w, h: lc === 'tall' ? h * 0.22 : h * 0.28 };
    const stageArea = land
      ? ctx.alt
        ? { x: w * 0.5, y: h * 0.12, w: w * 0.46, h: h * 0.68 }
        : { x: w * 0.22, y: h * 0.48, w: w * 0.56, h: h * 0.38 }
      : { x: ctx.content.x, y: titleRegion.y + titleRegion.h + s * 0.06, w: ctx.content.w, h: (lc === 'tall' ? h * 0.66 : h - ctx.safe.bottom) - (titleRegion.y + titleRegion.h + s * 0.06) };
    const device = fit(stageArea, 1.45, 0.92);
    const floorY = device.y + device.h + s * 0.02;
    const st = stack(ctx, titleRegion, { label: true });
    const centred = !(land && ctx.alt);
    return {
      tone: 'dark',
      layers: compact([
        bg('bg', w, h, ctx.background ?? radial(0.5, 0.75, 0.8, '#1c1a2c', '#0b0a10', '#050507')),
        rect('floor', { x: 0, y: floorY, w, h: h - floorY }, linear(180, rgba(C.indigo, 0.1), rgba('#000000', 0)), { name: 'Floor' }),
        ellipse('halo', { x: device.x - device.w * 0.25, y: device.y - device.h * 0.35, w: device.w * 1.5, h: device.h * 1.6 }, radial(0.5, 0.5, 0.5, rgba(ctx.accent, 0.38), rgba(ctx.accent, 0)), { name: 'Halo' }),
        ellipse('floor-glow', { x: device.x - device.w * 0.1, y: floorY - device.h * 0.08, w: device.w * 1.2, h: device.h * 0.22 }, radial(0.5, 0.5, 0.5, rgba(ctx.accent, 0.55), rgba(ctx.accent, 0)), { name: 'Floor glow' }),
        pattern('reflection', { x: device.x, y: floorY, w: device.w, h: device.h * 0.45 }, 'window', [ctx.accent, C.blueLight], ctx.seed, { dark: true, layout: ctx.fontAlt ? 'chart' : 'cards' }, { name: 'Reflection', opacity: 0.12, blur: Math.max(2, s * 0.006) }),
        pattern('device', device, 'window', [ctx.accent, C.blueLight], ctx.seed, { dark: true, layout: ctx.fontAlt ? 'chart' : 'cards' }, { name: 'Product card', shadow: { color: rgba(ctx.accent, 0.45), blur: s * 0.08, x: 0, y: 0 } }),
        line('edge', { x: device.x + device.w * 0.08, y: device.y, w: device.w * 0.84, h: 2 }, [0, 0.5, 1, 0.5], rgba('#ffffff', 0.6), Math.max(1, s * 0.002), { name: 'Rim light' }),
        pattern('sparks', { x: 0, y: 0, w, h }, 'particles', [C.cream, ctx.accent], ctx.seed, { count: Math.round((w * h) / 16000), size: s * 0.0025 }, { opacity: 0.55, name: 'Sparks' }),
        ...labelLayers(ctx, st.title.x, st.labelY, 'Introducing', { align: centred ? 'center' : 'left', w: st.title.w }),
        titleLayer(ctx, st.title, { align: centred ? 'center' : 'left', max: land ? 0.17 : 0.14, min: 0.04, mode: ctx.fontAlt ? 'serif' : 'color', emphColor: ctx.accent }),
        subtitleLayer(ctx, st.sub, { align: centred ? 'center' : 'left', opacity: 0.75 }),
      ]),
    };
  },
};

export const templates: TemplateDef[] = [futureIsBuilt, cinematicDark, epicTechnology, dramaticSpotlight, highContrastTrailer, atmosphericGradient, documentary, productReveal];
