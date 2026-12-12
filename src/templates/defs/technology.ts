import { C, SCHOOL } from '../../brand/tokens';
import { bg, ellipse, line, linear, pattern, radial, rect, text } from '../../core/kit';
import type { Layer } from '../../core/types';
import { mix, rgba } from '../../core/util';
import { textLayout } from '../../render/draw';
import { compact, fit, inset, labelLayers, stack, subtitleLayer, titleLayer } from '../helpers';
import type { TemplateContext, TemplateDef } from '../types';

type Box = { x: number; y: number; w: number; h: number };

/** Top of the usable text area: below the logo when the logo sits at the top. */
function topClear(ctx: TemplateContext, y: number): number {
  return ctx.logoPosition.startsWith('top') ? Math.max(y, ctx.logo.y + ctx.logo.h) : y;
}

/** Bottom of the usable text area: above the logo when the logo sits at the bottom. */
function bottomClear(ctx: TemplateContext, y: number): number {
  return ctx.logoPosition.startsWith('bottom') ? Math.min(y, ctx.logo.y) : y;
}

function rot(px: number, py: number, cx: number, cy: number, deg: number): [number, number] {
  const a = (deg * Math.PI) / 180;
  const dx = px - cx;
  const dy = py - cy;
  return [cx + dx * Math.cos(a) - dy * Math.sin(a), cy + dx * Math.sin(a) + dy * Math.cos(a)];
}

const pick = <T,>(lc: TemplateContext['lc'], v: Record<TemplateContext['lc'], T>): T => v[lc];

/* ------------------------------------------------------------------ 1. Futuristic Technology */
const futuristic: TemplateDef = {
  id: 'futuristic-technology',
  name: 'Futuristic Technology',
  category: 'Technology',
  collections: ['devfoundy'],
  description: 'Centred uppercase hero over a glowing perspective floor, a bright horizon line and light streaks.',
  tags: ['hero', 'perspective grid', 'neon', 'retro-future', 'dark'],
  accents: [C.orange, C.blueLight, SCHOOL.cs],
  defaultLogo: 'top-left',
  sample: 'How the Internet Works',
  sampleSubtitle: 'From undersea cables to your screen.',
  compose(ctx) {
    const { w, h, lc } = ctx;
    const s = Math.min(w, h);
    const c = ctx.content;
    const hz = h * pick(lc, { landscape: 0.72, square: 0.66, portrait: 0.68, tall: 0.62 });
    const top = topClear(ctx, c.y);
    const padX = lc === 'landscape' ? c.w * 0.05 : 0;
    const bottom = bottomClear(ctx, Math.min(hz - s * 0.05, c.y + c.h));
    const region = ctx.avoidLogo({ x: c.x + padX, y: top, w: c.w - padX * 2, h: bottom - top });
    const st = stack(ctx, region);
    const condensed = ctx.fontAlt;
    const max = condensed ? pick(lc, { landscape: 0.24, square: 0.2, portrait: 0.2, tall: 0.22 }) : pick(lc, { landscape: 0.16, square: 0.14, portrait: 0.14, tall: 0.15 });
    return {
      tone: 'dark',
      layers: compact<Layer>([
        bg('bg', w, h, ctx.background ?? linear(180, C.night, C.indigoDeep, mix(C.indigoDeep, C.band, 0.45))),
        pattern('stars', { x: 0, y: 0, w, h: hz }, 'particles', [C.cream, C.blueLight], ctx.seed, { count: Math.round((w * hz) / 16000), size: s * 0.0022, fade: 'top' }, { name: 'Stars', opacity: 0.55 }),
        ellipse('sun', { x: w / 2 - w * 0.55, y: hz - h * 0.42, w: w * 1.1, h: h * 0.84 }, radial(0.5, 0.5, 0.5, rgba(ctx.accent, 0.42), rgba(ctx.accent, 0.12), rgba(ctx.accent, 0)), { name: 'Horizon glow' }),
        pattern('streaks', { x: 0, y: hz - h * 0.34, w, h: h * 0.3 }, 'streaks', [ctx.accent, C.blueLight], ctx.seed + 7, { count: lc === 'landscape' ? 8 : 6, angle: ctx.alt ? -6 : 0, thickness: s * 0.004 }, { name: 'Light streaks', opacity: 0.55 }),
        rect('floor', { x: 0, y: hz, w, h: h - hz }, linear(180, mix(C.indigoDeep, C.band, 0.35), C.night), { name: 'Floor' }),
        pattern('floor-grid', { x: 0, y: hz, w, h: h - hz }, 'perspectiveGrid', [ctx.accent, rgba(C.night, 0)], ctx.seed, { horizon: 0, lines: lc === 'landscape' ? 20 : 12, line: Math.max(1, s * 0.0024), glow: true, fade: 'bottom' }, { name: 'Perspective grid' }),
        ellipse('horizon-glow', { x: w * 0.08, y: hz - s * 0.05, w: w * 0.84, h: s * 0.1 }, radial(0.5, 0.5, 0.5, rgba(ctx.accent, 0.7), rgba(ctx.accent, 0)), { name: 'Horizon bloom' }),
        rect('horizon', { x: 0, y: hz - s * 0.003, w, h: s * 0.006 }, linear(90, rgba(ctx.accent, 0), ctx.accent, C.cream, ctx.accent, rgba(ctx.accent, 0)), { name: 'Horizon line', shadow: { color: ctx.accent, blur: s * 0.03, x: 0, y: 0 } }),
        pattern('vignette', { x: 0, y: 0, w, h }, 'vignette', [C.night], 1, { inner: 0.35, strength: 0.65 }, { name: 'Vignette' }),
        ...labelLayers(ctx, region.x, st.labelY, 'Explained', { align: 'center', w: region.w }),
        titleLayer(ctx, st.title, {
          uppercase: true,
          align: 'center',
          font: condensed ? 'condensed' : 'sans',
          weight: condensed ? 400 : 800,
          tracking: condensed ? 0.01 : -0.03,
          lineHeight: condensed ? 0.95 : 1.0,
          max,
          mode: 'color',
          emphColor: ctx.accent,
          emphScale: ctx.alt ? 1.2 : 1,
          shadow: { color: rgba(C.night, 0.75), blur: s * 0.03, x: 0, y: s * 0.006 },
        }),
        subtitleLayer(ctx, st.sub, { align: 'center' }),
      ]),
    };
  },
};

/* ------------------------------------------------------------------ 2. Cyber Grid */
const cyberGrid: TemplateDef = {
  id: 'cyber-grid',
  name: 'Cyber Grid',
  category: 'Technology',
  collections: ['devfoundy'],
  description: 'Text column beside a tilted glowing grid panel with routed nodes and corner brackets; keyword in a highlight box.',
  tags: ['grid', 'panel', 'cyber', 'nodes', 'dark'],
  accents: [SCHOOL.cs, C.orange, SCHOOL.programming],
  defaultLogo: 'top-left',
  sample: 'What Is Encryption?',
  sampleSubtitle: 'How your messages stay private.',
  compose(ctx) {
    const { w, h, lc } = ctx;
    const s = Math.min(w, h);
    const c = ctx.content;
    const artFirst = ctx.alt; // art on the left (landscape) or top (vertical)
    let textR: Box;
    let artR: Box;
    if (lc === 'landscape') {
      const tw = c.w * 0.54;
      textR = artFirst ? { x: c.x + c.w - tw, y: c.y, w: tw, h: c.h } : { x: c.x, y: c.y, w: tw, h: c.h };
      artR = artFirst ? { x: 0, y: 0, w: w - tw - c.x - c.w * 0.03, h } : { x: c.x + tw + c.w * 0.03, y: 0, w: w - (c.x + tw + c.w * 0.03), h };
    } else {
      const share = pick(lc, { landscape: 0.5, square: 0.5, portrait: 0.5, tall: 0.48 });
      const th = c.h * share;
      const gap = c.h * 0.03;
      const artBottom = lc === 'tall' ? h * 0.9 : h;
      if (artFirst) {
        textR = { x: c.x, y: c.y + c.h - th, w: c.w, h: th };
        artR = { x: 0, y: lc === 'tall' ? h * 0.08 : 0, w, h: textR.y - gap - (lc === 'tall' ? h * 0.08 : 0) };
      } else {
        textR = { x: c.x, y: c.y, w: c.w, h: th };
        artR = { x: 0, y: c.y + th + gap, w, h: artBottom - (c.y + th + gap) };
      }
    }
    const tilt = (artFirst ? 1 : -1) * 7;
    const aspect = lc === 'landscape' ? 0.92 : lc === 'tall' ? 1.05 : 1.45;
    const panel = fit(artR, aspect, lc === 'landscape' ? 0.8 : 0.8);
    const pcx = panel.x + panel.w / 2;
    const pcy = panel.y + panel.h / 2;
    const cell = Math.max(16, Math.round(Math.min(panel.w, panel.h) / 6));
    const offX = (panel.w % cell) / 2;
    const offY = (panel.h % cell) / 2;
    const cols = Math.floor((panel.w - offX) / cell);
    const rows = Math.floor((panel.h - offY) / cell);
    // A routed path through grid intersections, rotated with the panel.
    const route: [number, number][] = [];
    let gx = 1;
    let gy = 1 + Math.floor(ctx.rng() * Math.max(1, rows - 2));
    route.push([gx, gy]);
    while (gx < cols - 1) {
      gx += 1;
      route.push([gx, gy]);
      if (ctx.rng() < 0.5 && gx < cols - 1) {
        gy = Math.min(rows - 1, Math.max(1, gy + (ctx.rng() < 0.5 ? -1 : 1)));
        route.push([gx, gy]);
      }
    }
    const pts = route.map(([i, j]) => rot(panel.x + offX + i * cell, panel.y + offY + j * cell, pcx, pcy, tilt));
    const nodeIdx = [0, Math.floor(pts.length / 2), pts.length - 1];
    const nr = s * 0.014;
    const region = ctx.avoidLogo(lc === 'landscape' ? { x: textR.x, y: topClear(ctx, textR.y), w: textR.w, h: bottomClear(ctx, textR.y + textR.h) - topClear(ctx, textR.y) } : textR);
    const st = stack(ctx, region);
    return {
      tone: 'dark',
      layers: compact<Layer>([
        bg('bg', w, h, ctx.background ?? linear(150, C.night, C.night2, C.indigoDeep)),
        pattern('bg-grid', { x: 0, y: 0, w, h }, 'grid', [rgba(C.indigo, 0.07)], 1, { cell: Math.round(s / 14), line: 1, fade: 'radial' }, { name: 'Backdrop grid' }),
        ellipse('glow', { x: pcx - panel.w, y: pcy - panel.h, w: panel.w * 2, h: panel.h * 2 }, radial(0.5, 0.5, 0.5, rgba(ctx.accent, 0.3), rgba(ctx.accent, 0)), { name: 'Panel glow' }),
        rect('panel-echo', { x: panel.x + s * 0.035, y: panel.y + s * 0.035, w: panel.w, h: panel.h }, rgba(ctx.accent, 0.06), { name: 'Panel echo', rotation: tilt * 1.7, radius: s * 0.015, stroke: { color: rgba(ctx.accent, 0.35), width: Math.max(1, s * 0.002), dash: [s * 0.012, s * 0.01] } }),
        rect('panel', panel, linear(160, rgba(C.night2, 0.96), rgba(C.indigoDeep, 0.96)), { name: 'Grid panel', rotation: tilt, radius: s * 0.015, stroke: { color: ctx.accent, width: Math.max(1.5, s * 0.004) }, shadow: { color: rgba(ctx.accent, 0.55), blur: s * 0.05, x: 0, y: 0 } }),
        pattern('panel-grid', panel, 'grid', [rgba(ctx.accent, 0.8), C.cream], ctx.seed, { cell, line: Math.max(1, s * 0.0018), glow: true, nodes: true, fade: 'radial' }, { name: 'Panel grid', rotation: tilt }),
        line('route', { x: 0, y: 0, w, h }, pts.flatMap(([x, y]) => [x / w, y / h]), ctx.accent, Math.max(2, s * 0.005), { name: 'Signal route', shadow: { color: ctx.accent, blur: s * 0.02, x: 0, y: 0 } }),
        ...nodeIdx.map((k, i) =>
          ellipse(`node-${i}`, { x: pts[k][0] - nr, y: pts[k][1] - nr, w: nr * 2, h: nr * 2 }, i === 1 ? C.cream : ctx.accent, { name: `Node ${i + 1}`, shadow: { color: ctx.accent, blur: s * 0.03, x: 0, y: 0 } }),
        ),
        pattern('frame', inset(panel, -s * 0.035), 'frame', [ctx.accent], 1, { len: 0.14, line: Math.max(2, s * 0.005) }, { name: 'Corner brackets', rotation: tilt }),
        pattern('scanlines', { x: 0, y: 0, w, h }, 'scanlines', [C.night], 1, { gap: Math.max(3, Math.round(s / 220)), alpha: 0.18 }, { name: 'Scanlines' }),
        ...labelLayers(ctx, st.title.x, st.labelY, 'Deep Dive'),
        titleLayer(ctx, st.title, {
          font: ctx.fontAlt ? 'grotesk' : 'sans',
          weight: ctx.fontAlt ? 700 : 800,
          mode: 'box',
          emphColor: ctx.accent,
          boxText: C.night,
          max: pick(lc, { landscape: 0.18, square: 0.14, portrait: 0.14, tall: 0.15 }),
          isolate: ctx.alt,
          valign: lc === 'landscape' ? 'middle' : artFirst ? 'top' : 'bottom',
        }),
        subtitleLayer(ctx, st.sub),
      ]),
    };
  },
};

/* ------------------------------------------------------------------ 3. AI Intelligence */
const aiIntelligence: TemplateDef = {
  id: 'ai-intelligence',
  name: 'AI Intelligence',
  category: 'Technology',
  collections: ['devfoundy', 'educational'],
  description: 'A glowing wireframe core orbited by particles on one side, the title with a serif accent on the other.',
  tags: ['ai', 'sphere', 'glow', 'particles', 'serif', 'dark'],
  accents: [SCHOOL.ai, C.orange, C.blueLight],
  defaultLogo: 'top-left',
  sample: 'How AI Learns',
  sampleSubtitle: 'Patterns, practice and a lot of data.',
  compose(ctx) {
    const { w, h, lc } = ctx;
    const s = Math.min(w, h);
    const c = ctx.content;
    const flip = ctx.alt;
    let d: number;
    let cx: number;
    let cy: number;
    let region: Box;
    if (lc === 'landscape') {
      d = h * 0.8;
      cx = flip ? w * 0.25 : w * 0.75;
      cy = h * 0.52;
      const tw = c.w * 0.54;
      const tx = flip ? c.x + c.w - tw : c.x;
      const t = topClear(ctx, c.y);
      region = { x: tx, y: t, w: tw, h: bottomClear(ctx, c.y + c.h) - t };
    } else {
      d = pick(lc, { landscape: 0, square: s * 0.5, portrait: s * 0.6, tall: w * 0.68 });
      const artTop = lc === 'tall' ? c.y : c.y * 0.6;
      const textH = pick(lc, { landscape: 0, square: c.h * 0.46, portrait: c.h * 0.46, tall: c.h * 0.48 });
      if (flip) {
        // text first, core below
        const t = topClear(ctx, c.y);
        region = { x: c.x, y: t, w: c.w, h: c.y + textH - t };
        cy = (c.y + textH + (lc === 'tall' ? c.y + c.h : h)) / 2 + (lc === 'tall' ? 0 : s * 0.01);
      } else {
        cy = artTop + d / 2 + s * 0.02;
        const ry = c.y + c.h - textH;
        region = { x: c.x, y: ry, w: c.w, h: bottomClear(ctx, c.y + c.h) - ry };
      }
      cx = w * (flip ? 0.5 : 0.56);
    }
    region = ctx.avoidLogo(region);
    const st = stack(ctx, region);
    const orbitDeg = flip ? 16 : -16;
    const landscape = lc === 'landscape';
    return {
      tone: 'dark',
      layers: compact<Layer>([
        bg('bg', w, h, ctx.background ?? radial(cx / w, cy / h, 0.85, mix(C.band, C.indigoDeep, 0.35), C.indigoDeep, C.night)),
        ellipse('halo', { x: cx - d * 1.1, y: cy - d * 1.1, w: d * 2.2, h: d * 2.2 }, radial(0.5, 0.5, 0.5, rgba(ctx.accent, 0.38), rgba(SCHOOL.ai, 0.12), rgba(SCHOOL.ai, 0)), { name: 'Halo' }),
        pattern('rings', { x: cx - d * 0.85, y: cy - d * 0.85, w: d * 1.7, h: d * 1.7 }, 'rings', [ctx.accent, C.blueLight], ctx.seed, { count: 5, line: Math.max(1, s * 0.0018), fade: 'radial' }, { name: 'Signal rings', opacity: 0.55 }),
        pattern('particles', { x: cx - d * 1.1, y: cy - d * 1.1, w: d * 2.2, h: d * 2.2 }, 'particles', [C.cream, SCHOOL.ai, ctx.accent], ctx.seed + 3, { count: 140, size: s * 0.0045, fade: 'radial' }, { name: 'Particles' }),
        ellipse('orbit', { x: cx - d * 0.75, y: cy - d * 0.2, w: d * 1.5, h: d * 0.4 }, 'rgba(0,0,0,0)', { name: 'Orbit', rotation: orbitDeg, stroke: { color: rgba(C.blueLight, 0.55), width: Math.max(1, s * 0.003) } }),
        pattern('core', { x: cx - d / 2, y: cy - d / 2, w: d, h: d }, 'sphere', [C.blueLight, ctx.accent], 1, { tilt: 0.3, line: Math.max(1, s * 0.0022) }, { name: 'AI core', shadow: { color: rgba(ctx.accent, 0.7), blur: s * 0.04, x: 0, y: 0 } }),
        ellipse('core-light', { x: cx - d * 0.2, y: cy - d * 0.2, w: d * 0.4, h: d * 0.4 }, radial(0.5, 0.5, 0.5, rgba(C.cream, 0.85), rgba(ctx.accent, 0.4), rgba(ctx.accent, 0)), { name: 'Core light' }),
        (() => {
          const [sx, sy] = rot(cx + d * 0.75, cy, cx, cy, orbitDeg);
          const r = s * 0.014;
          return ellipse('satellite', { x: sx - r, y: sy - r, w: r * 2, h: r * 2 }, C.cream, { name: 'Satellite', shadow: { color: ctx.accent, blur: s * 0.03, x: 0, y: 0 } });
        })(),
        landscape
          ? rect('shade', { x: flip ? w * 0.4 : 0, y: 0, w: w * 0.6, h }, flip ? linear(90, rgba(C.night, 0), rgba(C.night, 0.75)) : linear(90, rgba(C.night, 0.75), rgba(C.night, 0)), { name: 'Text shade' })
          : rect('shade', { x: 0, y: region.y - s * 0.1, w, h: region.h + s * 0.2 }, linear(180, rgba(C.night, 0), rgba(C.night, 0.7), rgba(C.night, 0.7), rgba(C.night, 0)), { name: 'Text shade' }),
        ...labelLayers(ctx, st.title.x, st.labelY, 'AI Explained'),
        titleLayer(ctx, st.title, {
          font: ctx.fontAlt ? 'grotesk' : 'sans',
          weight: ctx.fontAlt ? 700 : 800,
          mode: ctx.fontAlt ? 'color' : 'serif',
          emphColor: ctx.accent,
          emphWeight: ctx.fontAlt ? 700 : 500,
          max: landscape ? 0.18 : pick(lc, { landscape: 0, square: 0.14, portrait: 0.14, tall: 0.15 }),
          isolate: ctx.alt,
          emphScale: ctx.fontAlt ? 1 : 1.08,
          valign: landscape ? 'middle' : flip ? 'bottom' : 'top',
        }),
        subtitleLayer(ctx, st.sub),
      ]),
    };
  },
};

/* ------------------------------------------------------------------ 4. Neural Network */
const neuralNetwork: TemplateDef = {
  id: 'neural-network',
  name: 'Neural Network',
  category: 'Technology',
  collections: ['devfoundy', 'educational'],
  description: 'A neural network spanning the canvas behind a dark gradient, with a large bottom-left title and an underlined keyword.',
  tags: ['ai', 'neural network', 'machine learning', 'underline', 'dark'],
  accents: [C.orange, SCHOOL.ai, C.blueLight],
  defaultLogo: 'top-right',
  sample: 'How Neural Networks Think',
  sampleSubtitle: 'Layers, weights and a little bit of maths.',
  compose(ctx) {
    const { w, h, lc } = ctx;
    const s = Math.min(w, h);
    const c = ctx.content;
    const landscape = lc === 'landscape';
    const net: Box = landscape
      ? ctx.alt
        ? { x: w * 0.3, y: h * 0.04, w: w * 0.68, h: h * 0.92 }
        : { x: w * 0.06, y: -h * 0.02, w: w * 0.92, h: h * 1.0 }
      : lc === 'tall'
        ? { x: w * 0.02, y: h * 0.1, w: w * 0.96, h: h * 0.52 }
        : { x: w * 0.02, y: h * 0.02, w: w * 0.96, h: h * (lc === 'square' ? 0.6 : 0.62) };
    const layersN = landscape ? (ctx.alt ? 5 : 6) : 4;
    const titleTop = landscape ? c.y + c.h * 0.3 : c.y + c.h * pick(lc, { landscape: 0, square: 0.4, portrait: 0.42, tall: 0.42 });
    const tw = landscape ? c.w * 0.74 : c.w;
    const region = ctx.avoidLogo({ x: c.x, y: titleTop, w: tw, h: bottomClear(ctx, c.y + c.h) - titleTop });
    const st = stack(ctx, region, { label: false });
    const condensed = ctx.fontAlt;
    const labelY = c.y;
    return {
      tone: 'dark',
      layers: compact<Layer>([
        bg('bg', w, h, ctx.background ?? linear(160, C.indigoDeep, C.night)),
        ellipse('glow', { x: net.x + net.w * 0.2, y: net.y, w: net.w * 0.9, h: net.h }, radial(0.5, 0.5, 0.5, rgba(ctx.accent, 0.22), rgba(ctx.accent, 0)), { name: 'Network glow' }),
        pattern('network', net, 'neural', [ctx.accent, C.blueLight], ctx.seed, { layers: layersN, line: Math.max(1, s * 0.0022), node: 0.15 }, { name: 'Neural network' }),
        pattern('particles', { x: 0, y: 0, w, h }, 'particles', [C.cream, ctx.accent], ctx.seed + 5, { count: Math.round((w * h) / 20000), size: s * 0.0025 }, { name: 'Particles', opacity: 0.5 }),
        rect('shade-bottom', { x: 0, y: h * (landscape ? 0.2 : 0.3), w, h: h * (landscape ? 0.8 : 0.7) }, linear(180, rgba(C.night, 0), rgba(C.night, 0.82), rgba(C.night, 0.95)), { name: 'Bottom shade' }),
        landscape ? rect('shade-left', { x: 0, y: 0, w: w * 0.7, h }, linear(90, rgba(C.night, 0.8), rgba(C.night, 0)), { name: 'Left shade' }) : null,
        ...labelLayers(ctx, c.x, labelY, 'Machine Learning', { w: c.w * 0.6 }),
        rect('rule', { x: st.title.x, y: st.title.y - s * 0.03, w: s * 0.09, h: Math.max(2, s * 0.007) }, ctx.accent, { name: 'Accent rule' }),
        titleLayer(ctx, st.title, {
          font: condensed ? 'condensed' : 'sans',
          weight: condensed ? 400 : 800,
          uppercase: condensed,
          tracking: condensed ? 0.01 : -0.045,
          lineHeight: condensed ? 0.95 : 1.02,
          mode: 'underline',
          emphColor: ctx.accent,
          max: condensed ? pick(lc, { landscape: 0.26, square: 0.2, portrait: 0.2, tall: 0.22 }) : pick(lc, { landscape: 0.19, square: 0.15, portrait: 0.15, tall: 0.16 }),
          isolate: ctx.alt,
          valign: 'bottom',
        }),
        subtitleLayer(ctx, st.sub),
      ]),
    };
  },
};

/* ------------------------------------------------------------------ 5. Circuit Board */
const circuitBoard: TemplateDef = {
  id: 'circuit-board',
  name: 'Circuit Board',
  category: 'Technology',
  collections: ['devfoundy'],
  description: 'Full-bleed circuit traces with the title set inside a central chip plate edged with pins.',
  tags: ['circuit', 'chip', 'hardware', 'electronics', 'dark'],
  accents: [SCHOOL.programming, C.orange, C.orangeSoft],
  defaultLogo: 'top-left',
  sample: 'How Binary Works',
  sampleSubtitle: 'Ones, zeros and everything in between.',
  compose(ctx) {
    const { w, h, lc } = ctx;
    const s = Math.min(w, h);
    const c = ctx.content;
    const green = SCHOOL.programming;
    const cw = c.w * pick(lc, { landscape: ctx.alt ? 0.62 : 0.72, square: 0.86, portrait: 0.88, tall: 0.94 });
    const ch = c.h * pick(lc, { landscape: ctx.alt ? 0.7 : 0.62, square: 0.6, portrait: 0.56, tall: 0.54 });
    let cy = c.y + c.h / 2 + s * 0.02;
    // Keep the chip clear of a top/bottom logo.
    const tTop = topClear(ctx, c.y) + s * 0.05;
    if (cy - ch / 2 < tTop) cy = tTop + ch / 2;
    const tBot = bottomClear(ctx, c.y + c.h) - s * 0.05;
    if (cy + ch / 2 > tBot) cy = tBot - ch / 2;
    const chip: Box = { x: w / 2 - cw / 2, y: cy - ch / 2, w: cw, h: ch };
    const pinLen = s * 0.035;
    const pinW = s * 0.012;
    const nH = lc === 'landscape' ? 12 : lc === 'tall' ? 7 : 9;
    const nV = lc === 'landscape' ? 6 : lc === 'tall' ? 9 : 7;
    const pins: Layer[] = [];
    const rng = ctx.rng;
    const trace = (id: string, x0: number, y0: number, dx: number, dy: number) => {
      const l1 = s * (0.03 + rng() * 0.05);
      const l2 = s * (0.04 + rng() * 0.1);
      const side = rng() < 0.5 ? -1 : 1;
      const x1 = x0 + dx * l1;
      const y1 = y0 + dy * l1;
      const x2 = x1 + (dx || side) * l2 * 0.7;
      const y2 = y1 + (dy || side) * l2 * 0.7;
      const pts = [x0, y0, x1, y1, x2, y2];
      pins.push(line(id, { x: 0, y: 0, w, h }, pts.map((v, i) => (i % 2 ? v / h : v / w)), rgba(green, 0.55), Math.max(1.5, s * 0.003), { name: 'Pin trace' }));
      const r = s * 0.007;
      pins.push(ellipse(`${id}-pad`, { x: x2 - r, y: y2 - r, w: r * 2, h: r * 2 }, rng() < 0.25 ? C.orange : green, { name: 'Pad' }));
    };
    for (let i = 0; i < nH; i++) {
      const x = chip.x + (chip.w * (i + 1)) / (nH + 1) - pinW / 2;
      pins.push(rect(`pin-t-${i}`, { x, y: chip.y - pinLen, w: pinW, h: pinLen }, linear(180, mix(green, C.cream, 0.35), green), { name: 'Pin' }));
      pins.push(rect(`pin-b-${i}`, { x, y: chip.y + chip.h, w: pinW, h: pinLen }, linear(0, mix(green, C.cream, 0.35), green), { name: 'Pin' }));
      if (i % 2 === 0) {
        trace(`trace-t-${i}`, x + pinW / 2, chip.y - pinLen, 0, -1);
        trace(`trace-b-${i}`, x + pinW / 2, chip.y + chip.h + pinLen, 0, 1);
      }
    }
    for (let i = 0; i < nV; i++) {
      const y = chip.y + (chip.h * (i + 1)) / (nV + 1) - pinW / 2;
      pins.push(rect(`pin-l-${i}`, { x: chip.x - pinLen, y, w: pinLen, h: pinW }, linear(90, mix(green, C.cream, 0.35), green), { name: 'Pin' }));
      pins.push(rect(`pin-r-${i}`, { x: chip.x + chip.w, y, w: pinLen, h: pinW }, linear(270, mix(green, C.cream, 0.35), green), { name: 'Pin' }));
      if (i % 2 === 1) {
        trace(`trace-l-${i}`, chip.x - pinLen, y + pinW / 2, -1, 0);
        trace(`trace-r-${i}`, chip.x + chip.w + pinLen, y + pinW / 2, 1, 0);
      }
    }
    const innerPad = s * 0.045;
    const inner = inset(chip, innerPad + (lc === 'landscape' ? chip.w * 0.04 : 0), innerPad);
    const st = stack(ctx, inner);
    const condensed = ctx.fontAlt;
    return {
      tone: 'dark',
      layers: compact<Layer>([
        bg('bg', w, h, ctx.background ?? radial(0.5, 0.5, 0.75, mix(C.night2, green, 0.1), C.night)),
        pattern('circuit', { x: 0, y: 0, w, h }, 'circuit', [green, C.orange], ctx.seed, { cell: Math.round(s / 24), line: Math.max(1.5, s * 0.0028), chips: 1 }, { name: 'Circuit traces', opacity: 0.6 }),
        ellipse('calm', { x: chip.x - chip.w * 0.25, y: chip.y - chip.h * 0.35, w: chip.w * 1.5, h: chip.h * 1.7 }, radial(0.5, 0.5, 0.5, rgba(C.night, 0.85), rgba(C.night, 0)), { name: 'Centre calm' }),
        ...pins,
        rect('chip', chip, linear(160, mix(C.night2, green, 0.06), C.night), { name: 'Chip plate', radius: s * 0.02, stroke: { color: rgba(green, 0.85), width: Math.max(1.5, s * 0.004) }, shadow: { color: rgba(green, 0.45), blur: s * 0.05, x: 0, y: 0 } }),
        rect('chip-bevel', inset(chip, s * 0.016), 'rgba(0,0,0,0)', { name: 'Chip bevel', radius: s * 0.012, stroke: { color: rgba(green, 0.22), width: Math.max(1, s * 0.002) } }),
        ellipse('chip-dot', { x: chip.x + s * 0.03, y: chip.y + s * 0.03, w: s * 0.022, h: s * 0.022 }, C.orange, { name: 'Orientation mark' }),
        ...labelLayers(ctx, inner.x, st.labelY, 'Tech Explained', { align: 'center', w: inner.w, star: C.orange }),
        titleLayer(ctx, st.title, {
          align: 'center',
          font: condensed ? 'condensed' : 'sans',
          weight: condensed ? 400 : 800,
          uppercase: condensed,
          tracking: condensed ? 0.02 : -0.04,
          lineHeight: condensed ? 0.95 : 1.02,
          mode: 'color',
          emphColor: ctx.accent,
          max: condensed ? pick(lc, { landscape: 0.2, square: 0.17, portrait: 0.17, tall: 0.18 }) : pick(lc, { landscape: 0.14, square: 0.12, portrait: 0.12, tall: 0.13 }),
          emphScale: ctx.alt ? 1.12 : 1,
        }),
        subtitleLayer(ctx, st.sub, { align: 'center', size: 0.036 }),
      ]),
    };
  },
};

/* ------------------------------------------------------------------ 6. Digital Infrastructure */
const digitalInfrastructure: TemplateDef = {
  id: 'digital-infrastructure',
  name: 'Digital Infrastructure',
  category: 'Technology',
  collections: ['devfoundy'],
  description: 'Light paper stage: isometric server-rack bars and a dashed systems diagram, title top-left under a mono label.',
  tags: ['infrastructure', 'servers', 'cloud', 'isometric', 'light'],
  accents: [C.blue, C.orange, C.band],
  defaultLogo: 'bottom-left',
  sample: 'Where the Cloud Really Lives',
  sampleSubtitle: 'A tour of the data centre.',
  compose(ctx) {
    const { w, h, lc } = ctx;
    const s = Math.min(w, h);
    const c = ctx.content;
    const landscape = lc === 'landscape';
    const isoBox: Box = landscape
      ? { x: w * 0.5, y: h * 0.3, w: w * 0.47, h: h * 0.64 }
      : lc === 'tall'
        ? { x: w * 0.16, y: h * 0.5, w: w * 0.8, h: h * 0.28 }
        : { x: w * 0.28, y: h * (lc === 'square' ? 0.56 : 0.58), w: w * 0.68, h: h * (lc === 'square' ? 0.38 : 0.36) };
    const diagBox: Box = landscape
      ? { x: w * 0.46, y: c.y * 0.6, w: w * 0.52, h: h * 0.5 }
      : lc === 'tall'
        ? { x: w * 0.04, y: h * 0.42, w: w * 0.92, h: h * 0.2 }
        : { x: w * 0.04, y: h * 0.5, w: w * 0.92, h: h * 0.24 };
    const top = topClear(ctx, c.y);
    const tRegion: Box = landscape
      ? { x: c.x, y: top, w: c.w * 0.55, h: c.y + c.h * 0.78 - top }
      : { x: c.x, y: top, w: c.w, h: (lc === 'tall' ? h * 0.4 : diagBox.y - s * 0.02) - top };
    const region = ctx.avoidLogo(tRegion);
    const st = stack(ctx, region);
    const n = landscape ? 7 : lc === 'tall' ? 6 : 6;
    return {
      tone: 'light',
      layers: compact<Layer>([
        bg('bg', w, h, ctx.background ?? linear(170, C.paper, C.panel)),
        pattern('dots', { x: 0, y: 0, w, h }, 'dots', [rgba(C.ink, 0.14)], 1, { step: Math.round(s / 34), r: Math.max(1, s * 0.0018), fade: landscape ? 'right' : 'bottom' }, { name: 'Dot grid' }),
        pattern('diagram', diagBox, 'diagram', [ctx.accent, C.muted], ctx.seed, { cols: landscape ? 4 : 5, rows: 3, line: Math.max(1, s * 0.0022), nodeFill: rgba(C.surface, 0.9) }, { name: 'Systems diagram', opacity: 0.45 }),
        ellipse('floor-shadow', { x: isoBox.x - isoBox.w * 0.05, y: isoBox.y + isoBox.h * 0.78, w: isoBox.w * 1.15, h: isoBox.h * 0.3 }, radial(0.5, 0.5, 0.5, rgba(C.ink, 0.14), rgba(C.ink, 0)), { name: 'Floor shadow' }),
        pattern('racks', isoBox, 'iso', [C.orange, ctx.accent === C.orange ? C.blue : ctx.accent], ctx.seed, { bars: n, highlight: ctx.alt ? 1 : n - 2, shape: ctx.alt ? 'random' : 'rise' }, { name: 'Server racks' }),
        rect('base-line', { x: isoBox.x, y: isoBox.y + isoBox.h - s * 0.004, w: isoBox.w, h: Math.max(1, s * 0.003) }, rgba(C.ink, 0.25), { name: 'Base line' }),
        ...labelLayers(ctx, st.title.x, st.labelY, 'Infrastructure', { color: C.ink, star: C.orange }),
        titleLayer(ctx, st.title, {
          color: C.ink,
          font: ctx.fontAlt ? 'grotesk' : 'sans',
          weight: ctx.fontAlt ? 700 : 800,
          mode: ctx.fontAlt ? 'scale' : 'color',
          emphColor: ctx.accent,
          emphScale: ctx.fontAlt ? 1.25 : 1,
          max: pick(lc, { landscape: 0.16, square: 0.13, portrait: 0.13, tall: 0.14 }),
          isolate: ctx.alt,
          valign: 'top',
        }),
        subtitleLayer(ctx, st.sub, { color: C.inkSoft, opacity: 1 }),
      ]),
    };
  },
};

/* ------------------------------------------------------------------ 7. Quantum Computing */
const quantumComputing: TemplateDef = {
  id: 'quantum-computing',
  name: 'Quantum Computing',
  category: 'Technology',
  collections: ['devfoundy'],
  description: 'Glowing qubit orbitals on deep indigo with a radial glow and an italic serif accent word.',
  tags: ['quantum', 'qubits', 'orbitals', 'science', 'serif', 'dark'],
  accents: [C.indigo, C.orange, SCHOOL.ai],
  defaultLogo: 'top-left',
  sample: 'What Is a Qubit?',
  sampleSubtitle: 'Superposition without the headache.',
  compose(ctx) {
    const { w, h, lc } = ctx;
    const s = Math.min(w, h);
    const c = ctx.content;
    const landscape = lc === 'landscape';
    const flip = ctx.alt;
    let d: number;
    let qx: number;
    let qy: number;
    let tRegion: Box;
    const top = topClear(ctx, c.y);
    if (landscape) {
      d = h * 1.0;
      qx = flip ? w * 0.27 : w * 0.73;
      qy = h * 0.5;
      const tw = c.w * 0.5;
      tRegion = { x: flip ? c.x + c.w - tw : c.x, y: top, w: tw, h: bottomClear(ctx, c.y + c.h) - top };
    } else {
      d = pick(lc, { landscape: 0, square: s * 0.62, portrait: s * 0.7, tall: w * 0.92 });
      qx = w * (flip ? 0.42 : 0.6);
      qy = pick(lc, { landscape: 0, square: c.y + d * 0.36, portrait: c.y + d * 0.42, tall: c.y + c.h * 0.24 });
      const ty = c.y + c.h * pick(lc, { landscape: 0, square: 0.5, portrait: 0.5, tall: 0.52 });
      tRegion = { x: c.x, y: ty, w: c.w, h: bottomClear(ctx, c.y + c.h) - ty };
    }
    const region = ctx.avoidLogo(tRegion);
    const st = stack(ctx, region);
    return {
      tone: 'dark',
      layers: compact<Layer>([
        bg('bg', w, h, ctx.background ?? radial(qx / w, qy / h, 0.9, mix(C.band, C.indigoDeep, 0.4), C.indigoDeep, C.night)),
        pattern('stars', { x: 0, y: 0, w, h }, 'particles', [C.cream, C.indigoLine], ctx.seed, { count: Math.round((w * h) / 9000), size: s * 0.002 }, { name: 'Stars', opacity: 0.55 }),
        ellipse('glow', { x: qx - d * 0.9, y: qy - d * 0.9, w: d * 1.8, h: d * 1.8 }, radial(0.5, 0.5, 0.5, rgba(ctx.accent, 0.4), rgba(C.indigo, 0.12), rgba(C.indigo, 0)), { name: 'Quantum glow' }),
        pattern('rings', { x: qx - d * 0.8, y: qy - d * 0.8, w: d * 1.6, h: d * 1.6 }, 'rings', [C.orangeSoft, C.indigoLine], ctx.seed + 9, { count: 6, line: Math.max(1, s * 0.0016), fade: 'radial' }, { name: 'Probability rings', opacity: 0.45 }),
        pattern('qubits-back', { x: qx - d * 0.62, y: qy - d * 0.62, w: d * 1.24, h: d * 1.24 }, 'qubits', [C.indigoLine, C.blueLight], ctx.seed + 2, { count: 2, line: Math.max(1, s * 0.0018) }, { name: 'Outer orbitals', rotation: 28, opacity: 0.35 }),
        pattern('qubits', { x: qx - d / 2, y: qy - d / 2, w: d, h: d }, 'qubits', [ctx.accent, C.blueLight, C.orangeSoft], ctx.seed, { count: 3, line: Math.max(1.5, s * 0.0034) }, { name: 'Qubit orbitals' }),
        landscape
          ? rect('shade', { x: flip ? w * 0.45 : 0, y: 0, w: w * 0.55, h }, flip ? linear(90, rgba(C.indigoDeep, 0), rgba(C.indigoDeep, 0.8)) : linear(90, rgba(C.indigoDeep, 0.8), rgba(C.indigoDeep, 0)), { name: 'Text shade' })
          : rect('shade', { x: 0, y: region.y - s * 0.12, w, h: h - region.y + s * 0.12 }, linear(180, rgba(C.indigoDeep, 0), rgba(C.indigoDeep, 0.82)), { name: 'Text shade' }),
        ...labelLayers(ctx, st.title.x, st.labelY, 'Deep Dive', { star: C.orange }),
        titleLayer(ctx, st.title, {
          font: ctx.fontAlt ? 'grotesk' : 'sans',
          weight: ctx.fontAlt ? 700 : 800,
          mode: 'serif',
          emphColor: ctx.fontAlt ? C.orangeSoft : C.blueLight,
          emphWeight: 500,
          emphScale: ctx.alt ? 1.16 : 1.06,
          max: pick(lc, { landscape: 0.17, square: 0.14, portrait: 0.14, tall: 0.15 }),
          isolate: ctx.alt,
          valign: landscape ? 'middle' : 'top',
        }),
        subtitleLayer(ctx, st.sub),
      ]),
    };
  },
};

/* ------------------------------------------------------------------ 8. Terminal Interface */
const terminalInterface: TemplateDef = {
  id: 'terminal-interface',
  name: 'Terminal Interface',
  category: 'Technology',
  collections: ['devfoundy'],
  description: 'The whole canvas is a terminal window: chrome dots, a mono prompt, the title as output and a block cursor.',
  tags: ['terminal', 'cli', 'mono', 'developer', 'dark'],
  accents: [SCHOOL.programming, C.orange, C.blueLight],
  defaultLogo: 'bottom-right',
  sample: 'Why Bugs Are Called Bugs',
  sampleSubtitle: '# a short history of debugging',
  compose(ctx) {
    const { w, h, lc } = ctx;
    const s = Math.min(w, h);
    const c = ctx.content;
    const floating = ctx.alt;
    const m = s * (floating ? 0.06 : 0.03);
    const win: Box = lc === 'tall' ? { x: w * 0.04, y: h * 0.06, w: w * 0.92, h: h * 0.88 } : { x: m, y: m, w: w - m * 2, h: h - m * 2 };
    const barH = s * 0.075;
    const dot = barH * 0.32;
    const mono = s * pick(lc, { landscape: 0.034, square: 0.03, portrait: 0.03, tall: 0.032 });
    // Content column: inside the window, below the chrome and within the safe area.
    const colX = Math.max(c.x, win.x + s * 0.05);
    const colW = Math.min(c.x + c.w, win.x + win.w - s * 0.05) - colX;
    const yTop = Math.max(c.y, win.y + barH + s * 0.04);
    const yBot = bottomClear(ctx, Math.min(c.y + c.h, win.y + win.h - s * 0.04));
    let promptBox = ctx.avoidLogo({ x: colX, y: yTop, w: colW, h: mono * 1.6 });
    const cursorRow = mono * 1.8;
    const subH = ctx.subtitle ? s * 0.11 : 0;
    const titleRaw: Box = { x: colX, y: promptBox.y + promptBox.h + s * 0.03, w: colW * 0.96, h: yBot - (promptBox.y + promptBox.h + s * 0.03) - cursorRow - subH };
    let title = titleLayer(ctx, titleRaw, {
      font: 'mono',
      weight: ctx.fontAlt ? 500 : 700,
      uppercase: ctx.fontAlt,
      tracking: -0.03,
      lineHeight: 1.12,
      mode: 'box',
      emphColor: ctx.accent,
      boxText: C.night,
      max: pick(lc, { landscape: 0.19, square: 0.16, portrait: 0.16, tall: 0.15 }),
      valign: 'top',
    });
    // Centre the prompt + output block vertically in the window when the title leaves slack.
    try {
      const slack = title.h - textLayout(title).height - cursorRow;
      if (slack > 0) {
        const shift = slack * 0.45;
        promptBox = { ...promptBox, y: promptBox.y + shift };
        title = { ...title, y: title.y + shift, h: title.h - shift };
      }
    } catch {
      /* measuring unavailable: keep the top-aligned block */
    }
    // Block cursor right after the last output character (falls back to a fresh prompt line).
    let cur: Box = { x: title.x, y: title.y + title.h + mono * 0.3, w: mono * 0.62, h: mono * 1.15 };
    let curPrompt = true;
    try {
      const lay = textLayout(title);
      if (lay.lines.length) {
        let y = 0;
        for (let i = 0; i < lay.lines.length - 1; i++) y += lay.lines[i].height;
        const last = lay.lines[lay.lines.length - 1];
        const baseline = title.y + y + last.height / 2 + last.size * 0.35;
        const lastEmph = last.words.length && last.words[last.words.length - 1].emph;
        const cx = title.x + last.width + last.size * (lastEmph ? 0.35 : 0.18);
        const cw = last.size * 0.52;
        if (cx + cw <= title.x + titleRaw.w + s * 0.02) {
          cur = { x: cx, y: baseline - last.size * 0.78, w: cw, h: last.size * 0.9 };
          curPrompt = false;
        } else {
          cur = { x: title.x, y: title.y + lay.height + mono * 0.4, w: mono * 0.62, h: mono * 1.15 };
        }
      }
    } catch {
      /* measuring unavailable: keep the prompt-line fallback */
    }
    const subBox: Box = { x: colX, y: Math.max(cur.y + cur.h + s * 0.025, title.y + title.h + cursorRow * 0.2), w: colW, h: subH };
    const barLabel = (ctx.label || 'devfoundy — zsh').toLowerCase();
    const historyLines = '$ cd ~/devfoundy|$ ls topics|$ clear';
    const historyBox: Box | null = lc === 'tall' ? { x: colX, y: win.y + barH + s * 0.05, w: colW, h: c.y - (win.y + barH + s * 0.05) - s * 0.02 } : null;
    return {
      tone: 'dark',
      layers: compact<Layer>([
        bg('bg', w, h, ctx.background ?? (floating ? linear(150, C.indigoDeep, C.night) : C.night)),
        floating ? pattern('bg-grid', { x: 0, y: 0, w, h }, 'grid', [rgba(C.indigo, 0.08)], 1, { cell: Math.round(s / 16), fade: 'radial' }, { name: 'Backdrop grid' }) : null,
        rect('window', win, linear(180, C.night2, mix(C.night2, C.night, 0.6)), {
          name: 'Terminal window',
          radius: s * 0.022,
          stroke: { color: floating ? rgba(ctx.accent, 0.6) : C.nightLine, width: Math.max(1, s * 0.0025) },
          shadow: floating ? { color: rgba(ctx.accent, 0.35), blur: s * 0.06, x: 0, y: s * 0.01 } : undefined,
        }),
        rect('titlebar', { x: win.x, y: win.y, w: win.w, h: barH }, mix(C.night2, C.nightLine, 0.35), { name: 'Title bar', radius: s * 0.022 }),
        rect('titlebar-fill', { x: win.x, y: win.y + barH * 0.5, w: win.w, h: barH * 0.5 }, mix(C.night2, C.nightLine, 0.35), { name: 'Title bar base' }),
        rect('titlebar-rule', { x: win.x, y: win.y + barH, w: win.w, h: Math.max(1, s * 0.002) }, C.nightLine, { name: 'Title bar rule' }),
        ellipse('dot-close', { x: win.x + barH * 0.4, y: win.y + barH / 2 - dot / 2, w: dot, h: dot }, C.orange, { name: 'Window dot' }),
        ellipse('dot-min', { x: win.x + barH * 0.4 + dot * 1.6, y: win.y + barH / 2 - dot / 2, w: dot, h: dot }, SCHOOL.professional, { name: 'Window dot' }),
        ellipse('dot-max', { x: win.x + barH * 0.4 + dot * 3.2, y: win.y + barH / 2 - dot / 2, w: dot, h: dot }, SCHOOL.programming, { name: 'Window dot' }),
        text('label', ctx.avoidLogo({ x: win.x + win.w * 0.25, y: win.y, w: win.w * 0.5, h: barH }), barLabel, {
          name: 'Label', role: 'label', font: 'mono', weight: 500, maxSize: Math.round(s * 0.026), minSize: Math.round(s * 0.016), tracking: 0.04,
          color: C.cream, opacity: 0.55, align: 'center', valign: 'middle', maxLines: 1,
        }),
        historyBox && historyBox.h > mono * 2
          ? pattern('history', historyBox, 'terminal', [C.nightLine, C.cream], 1, { lines: historyLines, size: mono * 0.9 }, { name: 'History', opacity: 0.6 })
          : null,
        text('prompt', promptBox, '$ devfoundy explain', {
          name: 'Prompt', role: 'decor', font: 'mono', weight: 600, maxSize: Math.round(mono), minSize: Math.round(mono * 0.7), tracking: 0,
          color: rgba(C.cream, 0.75), valign: 'middle', maxLines: 1, emphasis: { words: [0], mode: 'color', color: ctx.accent },
        }),
        title,
        curPrompt
          ? text('cursor-prompt', { x: cur.x, y: cur.y - mono * 0.05, w: mono * 1.4, h: cur.h }, '$', {
              name: 'Cursor prompt', role: 'decor', font: 'mono', weight: 600, maxSize: Math.round(mono), minSize: Math.round(mono * 0.7), tracking: 0,
              color: ctx.accent, valign: 'middle', maxLines: 1,
            })
          : null,
        rect('cursor', curPrompt ? { ...cur, x: cur.x + mono * 1.2 } : cur, ctx.accent, { name: 'Block cursor', shadow: { color: rgba(ctx.accent, 0.6), blur: s * 0.02, x: 0, y: 0 } }),
        subtitleLayer(ctx, subBox, { font: 'mono', weight: 500, color: C.cream, opacity: 0.6, size: 0.032, tracking: 0 }),
        pattern('scanlines', win, 'scanlines', [C.night], 1, { gap: Math.max(3, Math.round(s / 240)), alpha: 0.2 }, { name: 'Scanlines' }),
      ]) as Layer[],
    };
  },
};

export const templates: TemplateDef[] = [
  futuristic,
  cyberGrid,
  aiIntelligence,
  neuralNetwork,
  circuitBoard,
  digitalInfrastructure,
  quantumComputing,
  terminalInterface,
];

