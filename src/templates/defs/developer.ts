import { C, SCHOOL } from '../../brand/tokens';
import { bg, ellipse, line, linear, pattern, radial, rect, text } from '../../core/kit';
import type { Layer } from '../../core/types';
import { mix, rgba } from '../../core/util';
import type { Box } from '../../engine/title';
import { compact, inset, labelLayers, stack, subtitleLayer, titleLayer } from '../helpers';
import type { TemplateContext, TemplateDef } from '../types';

// ------------------------------------------------------------------ shared helpers

/** Trim a full-width text region on the edge the logo sits on, so the title keeps its width. */
function clearLogo(ctx: TemplateContext, r: Box): Box {
  const l = ctx.logo;
  const ox = r.x < l.x + l.w && r.x + r.w > l.x;
  const oy = r.y < l.y + l.h && r.y + r.h > l.y;
  if (!ox || !oy) return r;
  if (ctx.logoPosition.startsWith('top')) {
    const y = l.y + l.h;
    return { x: r.x, y, w: r.w, h: r.y + r.h - y };
  }
  return { x: r.x, y: r.y, w: r.w, h: l.y - r.y };
}

/** Soft drop-shadow plate drawn under a floating window (kept off the pattern so glyphs stay crisp). */
function shadowPlate(id: string, b: Box, rot: number, s: number, radius: number, depth = 1, fill: string = C.night): Layer {
  return rect(`${id}-shadow`, b, fill, {
    name: 'Window shadow',
    radius,
    rotation: rot,
    shadow: { color: rgba(C.night, Math.min(0.85, 0.45 + depth * 0.2)), blur: s * 0.045 * depth, x: 0, y: s * 0.022 * depth },
  });
}

/** A terminal window: plate, title-bar dots and a `terminal` pattern sized so line geometry is known. */
function terminalPanel(id: string, b: Box, rot: number, s: number, lines: string[], colors: string[], o: { depth?: number; fill?: string; cols?: number } = {}) {
  const radius = Math.min(b.w, b.h) * 0.05;
  const bar = Math.max(s * 0.028, b.h * 0.11);
  const pad = Math.min(b.w, b.h) * 0.07;
  const inner = { x: b.x + pad, y: b.y + bar + pad * 0.7, w: b.w - pad * 2, h: b.h - bar - pad * 1.5 };
  const fs = Math.min(inner.h / (lines.length * 1.7 + 1.3), inner.w / (o.cols ?? 24));
  const dot = bar * 0.3;
  const layers: Layer[] = [
    shadowPlate(id, b, rot, s, radius, o.depth ?? 1, o.fill ?? C.night2),
    ...[0, 1, 2].map((i) =>
      ellipse(`${id}-dot${i}`, { x: b.x + bar * 0.45 + i * dot * 1.7, y: b.y + (bar - dot) / 2, w: dot, h: dot }, i === 0 ? rgba(C.orange, 0.85) : rgba(C.cream, 0.22), {
        name: 'Window control',
        rotation: rot,
      }),
    ),
    rect(`${id}-bar`, { x: b.x, y: b.y + bar, w: b.w, h: Math.max(1, s * 0.002) }, rgba(C.cream, 0.08), { name: 'Title bar rule', rotation: rot }),
    pattern(id, inner, 'terminal', colors, 1, { lines: lines.join('|'), size: fs }, { name: 'Terminal', rotation: rot }),
  ];
  return { layers, fs, inner };
}

/** Small bug glyph built from ellipses and lines. */
function bugGlyph(id: string, cx: number, cy: number, size: number, color: string, outline: string): Layer[] {
  const bw = size * 0.52;
  const bh = size * 0.7;
  const lw = Math.max(2, size * 0.06);
  const legs: Layer[] = [];
  [-0.18, 0.04, 0.26].forEach((dy, i) => {
    const y = cy + dy * size;
    legs.push(line(`${id}-legL${i}`, { x: cx - size * 0.5, y: y - size * 0.08, w: size * 0.5, h: size * 0.16 }, i === 1 ? [0, 0.5, 1, 0.5] : i === 0 ? [0, 0, 1, 1] : [0, 1, 1, 0], color, lw, { name: 'Bug leg' }));
    legs.push(line(`${id}-legR${i}`, { x: cx, y: y - size * 0.08, w: size * 0.5, h: size * 0.16 }, i === 1 ? [0, 0.5, 1, 0.5] : i === 0 ? [0, 1, 1, 0] : [0, 0, 1, 1], color, lw, { name: 'Bug leg' }));
  });
  return [
    ...legs,
    line(`${id}-antL`, { x: cx - size * 0.24, y: cy - size * 0.52, w: size * 0.18, h: size * 0.18 }, [0, 0, 1, 1], color, lw, { name: 'Bug antenna' }),
    line(`${id}-antR`, { x: cx + size * 0.06, y: cy - size * 0.52, w: size * 0.18, h: size * 0.18 }, [0, 1, 1, 0], color, lw, { name: 'Bug antenna' }),
    ellipse(`${id}-head`, { x: cx - size * 0.15, y: cy - size * 0.42, w: size * 0.3, h: size * 0.24 }, color, { name: 'Bug head', stroke: { color: outline, width: lw * 0.8 } }),
    ellipse(`${id}-body`, { x: cx - bw / 2, y: cy - bh * 0.38, w: bw, h: bh }, color, { name: 'Bug body', stroke: { color: outline, width: lw * 0.8 } }),
    line(`${id}-seam`, { x: cx - lw / 2, y: cy - bh * 0.3, w: lw, h: bh * 0.84 }, [0.5, 0, 0.5, 1], outline, lw * 0.8, { name: 'Bug seam' }),
  ];
}

// ------------------------------------------------------------------ 25. Code Editor

const codeEditor: TemplateDef = {
  id: 'code-editor',
  name: 'Code Editor',
  category: 'Developer',
  collections: ['devfoundy'],
  description: 'A large tilted, syntax-highlighted editor window with a soft drop shadow beside a bold title.',
  tags: ['code', 'editor', 'syntax', 'programming', 'dark'],
  accents: [C.orange, SCHOOL.programming, C.blueLight],
  defaultLogo: 'top-left',
  sample: 'Why Coding Languages Exist',
  sampleSubtitle: 'From machine code to modern syntax.',
  compose(ctx) {
    const { w, h, lc } = ctx;
    const s = Math.min(w, h);
    const c = ctx.content;
    const artEnd = !ctx.alt;
    let region: Box;
    let win: Box;
    let rot: number;
    if (lc === 'landscape') {
      const tw = c.w * 0.54;
      region = { x: artEnd ? c.x : c.x + c.w - tw, y: c.y, w: tw, h: c.h };
      const ww = w * 0.56;
      const wh = ww / 1.28;
      win = { x: artEnd ? w * 0.54 : -w * 0.1, y: (h - wh) / 2 + h * 0.04, w: ww, h: wh };
      rot = artEnd ? -4 : 4;
    } else if (lc === 'tall') {
      region = { x: c.x, y: c.y, w: c.w, h: c.h * 0.5 };
      const ww = w * 0.98;
      win = { x: artEnd ? w * 0.1 : -w * 0.08, y: c.y + c.h * 0.56, w: ww, h: ww / 1.3 };
      rot = artEnd ? -3 : 3;
    } else {
      region = { x: c.x, y: c.y, w: c.w, h: c.h * (lc === 'square' ? 0.5 : 0.53) };
      const ww = w * 0.9;
      win = { x: artEnd ? w * 0.15 : -w * 0.05, y: c.y + region.h + s * 0.07, w: ww, h: ww / 1.32 };
      rot = artEnd ? -3 : 3;
    }
    region = clearLogo(ctx, region);
    const st = stack(ctx, region);
    const radius = Math.min(win.w, win.h) * 0.04;
    const snippet = [0, 1, 2, 4][ctx.seed % 4];
    const files = ['build.ts', 'fetch.ts', 'binary.py', 'model.ts'];
    const glowSize = win.w * 1.5;
    return {
      tone: 'dark',
      layers: compact([
        bg('bg', w, h, ctx.background ?? linear(150, C.night, C.indigoDeep)),
        pattern('dots', { x: 0, y: 0, w, h }, 'dots', [rgba(C.indigo, 0.16)], ctx.seed, { step: Math.round(s / 26), r: s * 0.0024, fade: artEnd ? 'right' : 'left' }, { name: 'Dot grid' }),
        ellipse('glow', { x: win.x + win.w / 2 - glowSize / 2, y: win.y + win.h / 2 - glowSize / 2, w: glowSize, h: glowSize }, radial(0.5, 0.5, 0.5, rgba(ctx.accent, 0.3), rgba(ctx.accent, 0)), { name: 'Glow' }),
        shadowPlate('editor', win, rot, s, radius, 1.4),
        pattern('editor', win, 'code', [ctx.accent === C.orange ? C.orange : ctx.accent, ctx.accent === SCHOOL.programming ? C.orangeSoft : SCHOOL.programming, C.cream], ctx.seed, { snippet, file: files[[0, 1, 2, 4].indexOf(snippet)], bg: C.night2 }, { name: 'Code editor', rotation: rot }),
        rect('rule', { x: region.x, y: st.title.y - s * 0.012, w: s * 0.09, h: Math.max(3, s * 0.007) }, ctx.accent, { name: 'Accent rule' }),
        ...labelLayers(ctx, st.title.x, st.labelY, 'Code walkthrough'),
        titleLayer(ctx, { ...st.title, y: st.title.y + s * 0.01, h: st.title.h - s * 0.01 }, {
          font: ctx.fontAlt ? 'mono' : 'sans',
          weight: ctx.fontAlt ? 700 : 800,
          tracking: ctx.fontAlt ? -0.06 : -0.045,
          mode: ctx.fontAlt ? 'box' : 'color',
          emphColor: ctx.accent,
          boxText: C.night,
          max: lc === 'landscape' ? 0.21 : 0.16,
          isolate: ctx.alt,
        }),
        subtitleLayer(ctx, st.sub),
      ]),
    };
  },
};

// ------------------------------------------------------------------ 26. GitHub Inspired

const githubInspired: TemplateDef = {
  id: 'github-inspired',
  name: 'GitHub Inspired',
  category: 'Developer',
  collections: ['devfoundy', 'educational'],
  description: 'Light repository page: a contribution-style heatmap in programming greens, a mono repo path and a crisp ink title.',
  tags: ['git', 'repository', 'heatmap', 'commits', 'light'],
  accents: [C.blue, C.orange, C.band],
  defaultLogo: 'top-right',
  sample: 'Git in 10 Minutes',
  sampleSubtitle: 'Commit, branch, merge, repeat.',
  compose(ctx) {
    const { w, h, lc } = ctx;
    const s = Math.min(w, h);
    const c = ctx.content;
    const land = lc === 'landscape';
    const rows = 7;
    const headerH = Math.round(s * 0.07);
    const top = c.y + headerH + s * 0.025;
    let cols: number;
    let cell: number;
    let hm: Box;
    let region: Box;
    if (land) {
      cols = 7;
      cell = Math.floor(Math.min((c.h - headerH - s * 0.08) / rows, (c.w * 0.4) / cols));
      const hw = cols * cell;
      hm = { x: ctx.alt ? c.x + s * 0.03 : c.x + c.w - hw - s * 0.03, y: c.y + c.h - rows * cell - s * 0.03, w: hw, h: rows * cell };
      const gap = s * 0.1;
      region = ctx.alt ? { x: hm.x + hw + gap, y: top, w: c.x + c.w - (hm.x + hw + gap), h: c.y + c.h - top } : { x: c.x, y: top, w: hm.x - gap - c.x, h: c.y + c.h - top };
    } else {
      cols = lc === 'square' ? 15 : lc === 'portrait' ? 14 : 12;
      cell = Math.floor((c.w - s * 0.06) / cols);
      const hw = cols * cell;
      const hh = rows * cell;
      const hx = c.x + (c.w - hw) / 2;
      if (ctx.alt) {
        hm = { x: hx, y: top + s * 0.03, w: hw, h: hh };
        const ry = hm.y + hh + s * 0.08;
        region = { x: c.x, y: ry, w: c.w, h: c.y + c.h - ry };
      } else {
        hm = { x: hx, y: c.y + c.h - hh - s * 0.03, w: hw, h: hh };
        region = { x: c.x, y: top, w: c.w, h: hm.y - s * 0.1 - top };
      }
    }
    region = clearLogo(ctx, region);
    const st = stack(ctx, region);
    const card = { x: hm.x - s * 0.03, y: hm.y - s * 0.03, w: hm.w + s * 0.06, h: hm.h + s * 0.06 };
    const levels = [mix(SCHOOL.programming, C.paper, 0.55), SCHOOL.programming, mix(SCHOOL.programming, C.ink, 0.28), mix(SCHOOL.programming, C.ink, 0.5)];
    const pAct = Math.min(0.6, 62 / (rows * cols));
    const cells: Layer[] = [];
    for (let col = 0; col < cols; col++) {
      const wave = 0.65 + 0.35 * Math.sin(col * 0.7 + ctx.seed);
      for (let r = 0; r < rows; r++) {
        if (ctx.rng() > pAct * wave) continue;
        const hot = ctx.rng() < 0.08;
        const lvl = Math.min(3, Math.floor(ctx.rng() * 4 * wave + 0.4));
        cells.push(rect(`cell-${col}-${r}`, { x: hm.x + col * cell, y: hm.y + r * cell, w: cell, h: cell }, hot ? C.orange : levels[lvl], { name: 'Activity cell' }));
      }
    }
    const fs = Math.round(s * 0.034);
    const icon = fs * 1.05;
    const pathText = 'devfoundy / learn';
    const pathW = pathText.length * fs * 0.64;
    const headerBox = ctx.avoidLogo({ x: c.x + icon * 1.6, y: c.y, w: Math.min(pathW, c.w * 0.55), h: headerH });
    const pillX = headerBox.x + pathW + fs * 0.8;
    const pillW = fs * 3.4;
    const showPill = pillX + pillW < c.x + c.w * 0.62;
    return {
      tone: 'light',
      layers: compact([
        bg('bg', w, h, ctx.background ?? C.paper),
        rect('header-rule', { x: 0, y: c.y + headerH + s * 0.008, w, h: Math.max(1, s * 0.002) }, C.line, { name: 'Header rule' }),
        rect('repo-icon', { x: c.x, y: c.y + (headerH - icon) / 2, w: icon * 0.82, h: icon }, rgba(C.blue, 0.08), { name: 'Repo icon', radius: icon * 0.12, stroke: { color: C.inkSoft, width: Math.max(2, s * 0.004) } }),
        rect('repo-icon-spine', { x: c.x + icon * 0.2, y: c.y + (headerH - icon) / 2, w: Math.max(2, s * 0.004), h: icon }, C.inkSoft, { name: 'Repo icon spine' }),
        text('repo-path', headerBox, pathText, {
          name: 'Repo path',
          role: 'decor',
          font: 'mono',
          weight: 500,
          maxSize: fs,
          minSize: Math.round(fs * 0.6),
          tracking: 0,
          color: C.inkSoft,
          valign: 'middle',
          maxLines: 1,
          emphasis: { words: [2], mode: 'color', color: C.blue, weight: 700 },
        }),
        showPill && rect('branch-pill', { x: pillX, y: c.y + (headerH - fs * 1.6) / 2, w: pillW, h: fs * 1.6 }, C.surface, { name: 'Branch pill', radius: fs * 0.8, stroke: { color: C.line, width: Math.max(1.5, s * 0.003) } }),
        showPill && text('branch', { x: pillX, y: c.y + (headerH - fs * 1.6) / 2, w: pillW, h: fs * 1.6 }, 'main', { name: 'Branch', role: 'decor', font: 'mono', weight: 600, maxSize: Math.round(fs * 0.8), minSize: Math.round(fs * 0.5), tracking: 0, color: C.muted, align: 'center', valign: 'middle', maxLines: 1 }),
        rect('card', card, C.surface, { name: 'Activity card', radius: s * 0.02, stroke: { color: C.line, width: Math.max(1.5, s * 0.003) }, shadow: { color: rgba(C.ink, 0.08), blur: s * 0.03, x: 0, y: s * 0.01 } }),
        rect('cells-empty', hm, C.panel, { name: 'Empty cells' }),
        ...cells,
        pattern('cell-gaps', hm, 'grid', [C.surface], 1, { cell, line: Math.max(2, cell * 0.2) }, { name: 'Cell gaps' }),
        ...labelLayers(ctx, st.title.x, st.labelY, 'Version control', { color: C.ink }),
        titleLayer(ctx, st.title, {
          color: C.ink,
          font: ctx.fontAlt ? 'grotesk' : 'sans',
          weight: ctx.fontAlt ? 700 : 800,
          mode: ctx.fontAlt ? 'underline' : 'color',
          emphColor: ctx.accent,
          max: land ? 0.17 : 0.15,
          isolate: ctx.alt,
          emphScale: ctx.alt ? 1.12 : 1,
        }),
        subtitleLayer(ctx, st.sub, { color: C.inkSoft, opacity: 1 }),
      ]),
    };
  },
};

// ------------------------------------------------------------------ 27. Developer Workspace

const developerWorkspace: TemplateDef = {
  id: 'developer-workspace',
  name: 'Developer Workspace',
  category: 'Developer',
  collections: ['devfoundy'],
  description: 'Overlapping app, editor and terminal windows floating at different depths over brand blue, title in a solid night band.',
  tags: ['workspace', 'windows', 'terminal', 'setup', 'depth'],
  accents: [C.orange, C.orangeSoft, SCHOOL.programming],
  defaultLogo: 'top-left',
  sample: 'How Developers Actually Work',
  sampleSubtitle: 'The tools behind every app you use.',
  compose(ctx) {
    const { w, h, lc } = ctx;
    const s = Math.min(w, h);
    const c = ctx.content;
    const side = lc === 'landscape' && ctx.alt;
    let band: Box;
    let art: Box;
    if (lc === 'landscape') {
      if (side) {
        band = { x: 0, y: 0, w: w * 0.46, h };
        art = { x: w * 0.46, y: 0, w: w * 0.54, h };
      } else {
        band = { x: 0, y: h * 0.56, w, h: h * 0.44 };
        art = { x: 0, y: 0, w, h: h * 0.56 };
      }
    } else if (lc === 'tall') {
      band = { x: 0, y: h * 0.5, w, h: h * 0.5 };
      art = { x: 0, y: c.y, w, h: h * 0.5 - c.y };
    } else {
      const bh = lc === 'square' ? 0.44 : 0.46;
      band = { x: 0, y: h * (1 - bh), w, h: h * bh };
      art = { x: 0, y: 0, w, h: h * (1 - bh) };
    }
    // three windows at different depths inside the art zone
    const A = art;
    const flip = !side && ctx.alt;
    const fx = (x: number, ww: number) => (flip ? A.x + A.w - (x - A.x) - ww : x);
    let back: Box, mid: Box, front: Box;
    if (side) {
      back = { x: A.x + A.w * 0.18, y: h * 0.06, w: A.w * 0.72, h: A.w * 0.72 / 1.45 };
      mid = { x: A.x + A.w * 0.08, y: h * 0.36, w: A.w * 0.84, h: A.w * 0.84 / 1.5 };
      front = { x: A.x + A.w * 0.34, y: h * 0.66, w: A.w * 0.62, h: A.w * 0.62 / 2.1 };
    } else if (lc === 'landscape') {
      back = { x: A.w * 0.3, y: A.y - h * 0.06, w: w * 0.34, h: (w * 0.34) / 1.45 };
      mid = { x: A.w * 0.56, y: A.y + h * 0.08, w: w * 0.38, h: (w * 0.38) / 1.6 };
      front = { x: A.w * 0.12, y: A.y + h * 0.24, w: w * 0.36, h: (w * 0.36) / 2.3 };
    } else {
      const bw = w * 0.66;
      back = { x: w * 0.3, y: A.y + A.h * 0.12, w: bw, h: bw / 1.45 };
      mid = { x: -w * 0.04, y: A.y + A.h * 0.3, w: w * 0.7, h: (w * 0.7) / 1.5 };
      front = { x: w * 0.36, y: A.y + A.h * 0.58, w: w * 0.6, h: (w * 0.6) / 2.2 };
      if (lc === 'tall') {
        back = { ...back, y: A.y + A.h * 0.02 };
        mid = { ...mid, y: A.y + A.h * 0.24 };
        front = { ...front, y: A.y + A.h * 0.58 };
      }
    }
    back = { ...back, x: fx(back.x, back.w) };
    mid = { ...mid, x: fx(mid.x, mid.w) };
    front = { ...front, x: fx(front.x, front.w) };
    const rb = flip ? 4 : -4;
    const rm = flip ? -2 : 2;
    const rf = flip ? 2 : -1.5;
    const term = terminalPanel('terminal', front, rf, s, ['$ git pull', '$ npm install', '$ npm run dev', '> ready on localhost'], [ctx.accent, C.cream], { depth: 1.6 });
    const pad = s * 0.06;
    let textBox: Box = side
      ? { x: c.x, y: c.y + s * 0.04, w: band.w - c.x - pad * 0.8, h: c.h - s * 0.04 }
      : { x: c.x, y: band.y + pad * 0.9, w: c.w, h: Math.min(band.y + band.h, c.y + c.h) - band.y - pad * 0.9 };
    textBox = clearLogo(ctx, textBox);
    const st = stack(ctx, textBox);
    return {
      tone: 'dark',
      layers: compact([
        bg('bg', w, h, ctx.background ?? linear(160, C.blue, C.band)),
        pattern('grid', { x: 0, y: 0, w, h }, 'grid', [rgba(C.cream, 0.07)], ctx.seed, { cell: Math.round(s / 14), line: Math.max(1, s * 0.0015), fade: 'radial' }, { name: 'Grid' }),
        ellipse('glow', { x: A.x + A.w * 0.2, y: A.y - A.h * 0.2, w: A.w * 0.8, h: A.h * 1.2 }, radial(0.5, 0.5, 0.5, rgba(C.blueLight, 0.28), rgba(C.blueLight, 0)), { name: 'Glow' }),
        shadowPlate('app', back, rb, s, Math.min(back.w, back.h) * 0.05, 0.8, C.surface),
        pattern('app', back, 'window', [ctx.accent, C.blue], ctx.seed, { dark: false, layout: ctx.fontAlt ? 'chart' : 'cards' }, { name: 'App window', rotation: rb, opacity: 0.94 }),
        shadowPlate('editor', mid, rm, s, Math.min(mid.w, mid.h) * 0.04, 1.2),
        pattern('editor', mid, 'code', [ctx.accent, SCHOOL.programming, C.cream], ctx.seed, { snippet: ctx.fontAlt ? 5 : 1, file: ctx.fontAlt ? 'deploy.sh' : 'api.ts', bg: C.night2 }, { name: 'Code window', rotation: rm }),
        ...term.layers,
        rect('band', band, ctx.background ? rgba(C.night, 0.9) : C.night, { name: 'Title band', shadow: { color: rgba(C.night, 0.5), blur: s * 0.05, x: 0, y: 0 } }),
        rect('band-edge', side ? { x: band.x + band.w - s * 0.008, y: 0, w: s * 0.008, h } : { x: 0, y: band.y, w, h: s * 0.008 }, ctx.accent, { name: 'Band edge' }),
        ...labelLayers(ctx, st.title.x, st.labelY, 'Dev setup'),
        titleLayer(ctx, st.title, {
          font: ctx.fontAlt ? 'grotesk' : 'sans',
          mode: ctx.fontAlt ? 'serif' : 'color',
          emphColor: ctx.fontAlt ? C.blueLight : ctx.accent,
          emphWeight: ctx.fontAlt ? 500 : undefined,
          max: side ? 0.16 : lc === 'landscape' ? 0.17 : 0.15,
          isolate: ctx.alt,
          valign: side || lc === 'landscape' ? 'middle' : 'top',
        }),
        subtitleLayer(ctx, st.sub),
      ]),
    };
  },
};

// ------------------------------------------------------------------ 28. Software Architecture

const softwareArchitecture: TemplateDef = {
  id: 'software-architecture',
  name: 'Software Architecture',
  category: 'Developer',
  collections: ['devfoundy', 'academy'],
  description: 'A canvas-filling boxes-and-connectors diagram with the title set in a solid paper band.',
  tags: ['architecture', 'diagram', 'systems', 'backend', 'band'],
  accents: [C.orange, C.blueLight, SCHOOL.cs],
  defaultLogo: 'top-left',
  sample: 'What Is An API?',
  sampleSubtitle: 'How apps talk to each other.',
  compose(ctx) {
    const { w, h, lc } = ctx;
    const s = Math.min(w, h);
    const c = ctx.content;
    const top = ctx.alt;
    const bandShare = lc === 'landscape' ? (top ? 0.5 : 0.44) : lc === 'square' ? 0.46 : lc === 'portrait' ? 0.44 : 0.36;
    const bh = h * bandShare;
    let band: Box;
    if (lc === 'tall') band = top ? { x: 0, y: c.y, w, h: bh } : { x: 0, y: c.y + c.h - bh, w, h: bh };
    else band = top ? { x: 0, y: 0, w, h: bh } : { x: 0, y: h - bh, w, h: bh };
    const pad = s * 0.055;
    let tb: Box = { x: c.x, y: Math.max(band.y + pad, c.y), w: c.w, h: Math.min(band.y + band.h - pad, c.y + c.h) - Math.max(band.y + pad, c.y) };
    {
      // a band is wide and short: step sideways around the logo rather than losing height
      const l = ctx.logo;
      if (tb.x < l.x + l.w && tb.x + tb.w > l.x && tb.y < l.y + l.h && tb.y + tb.h > l.y) {
        tb = ctx.logoPosition.endsWith('left')
          ? { x: l.x + l.w, y: tb.y, w: tb.x + tb.w - (l.x + l.w), h: tb.h }
          : { x: tb.x, y: tb.y, w: l.x - tb.x, h: tb.h };
      }
    }
    const st = stack(ctx, tb);
    const diag: Box = { x: -w * 0.04, y: -h * 0.04, w: w * 1.08, h: h * 1.08 };
    const cols = lc === 'landscape' ? 5 : lc === 'tall' ? 3 : 4;
    const rows = lc === 'landscape' ? 4 : lc === 'tall' ? 7 : 5;
    const edgeY = top ? band.y + band.h : band.y;
    const ports = [0.22, 0.5, 0.78].map((t) => w * t + (ctx.rng() - 0.5) * w * 0.06);
    const pr = s * 0.014;
    const lw = Math.max(2, s * 0.004);
    return {
      tone: top && lc !== 'tall' ? 'light' : 'dark',
      layers: compact([
        bg('bg', w, h, ctx.background ?? linear(165, C.night, C.indigoDeep)),
        pattern('grid', { x: 0, y: 0, w, h }, 'grid', [rgba(C.indigo, 0.07)], ctx.seed, { cell: Math.round(s / 18), line: 1 }, { name: 'Grid' }),
        pattern('diagram', diag, 'diagram', [ctx.accent, C.blueLight], ctx.seed, { cols, rows, line: Math.max(2, s * 0.004), nodeFill: rgba(C.indigo, 0.1) }, { name: 'Architecture diagram' }),
        ...ports.flatMap((x, i) => [
          line(`port-line${i}`, { x: x - lw / 2, y: top ? edgeY : edgeY - s * 0.09, w: lw, h: s * 0.09 }, [0.5, 0, 0.5, 1], rgba(C.blueLight, 0.8), lw, { name: 'Connector', stroke: { color: rgba(C.blueLight, 0.8), width: lw, dash: [lw * 3, lw * 2.5] } }),
          ellipse(`port${i}`, { x: x - pr, y: (top ? edgeY + s * 0.09 : edgeY - s * 0.09) - pr, w: pr * 2, h: pr * 2 }, i === 1 ? ctx.accent : C.night, { name: 'Port', stroke: { color: i === 1 ? ctx.accent : C.blueLight, width: lw } }),
        ]),
        rect('band', band, C.paper, { name: 'Title band', shadow: { color: rgba(C.night, 0.6), blur: s * 0.06, x: 0, y: 0 } }),
        rect('band-rule', { x: 0, y: top ? band.y + band.h - s * 0.012 : band.y, w, h: s * 0.012 }, ctx.accent, { name: 'Band rule' }),
        ...labelLayers(ctx, st.title.x, st.labelY, 'Software architecture', { color: C.ink, star: C.orange }),
        titleLayer(ctx, st.title, {
          color: C.ink,
          font: ctx.fontAlt ? 'condensed' : 'sans',
          weight: ctx.fontAlt ? 400 : 800,
          uppercase: ctx.fontAlt,
          tracking: ctx.fontAlt ? 0 : -0.045,
          lineHeight: ctx.fontAlt ? 0.95 : 1.02,
          mode: ctx.fontAlt ? 'box' : 'color',
          emphColor: ctx.fontAlt ? C.orange : C.blue,
          boxText: C.night,
          max: ctx.fontAlt ? 0.2 : 0.15,
        }),
        subtitleLayer(ctx, st.sub, { color: C.inkSoft, opacity: 1 }),
      ]),
    };
  },
};

// ------------------------------------------------------------------ 29. Debugging

const debugging: TemplateDef = {
  id: 'debugging',
  name: 'Debugging',
  category: 'Developer',
  collections: ['devfoundy'],
  description: 'An error console with a highlighted failing line, a stack-trace tail and a bug glyph; the keyword gets boxed.',
  tags: ['debugging', 'error', 'console', 'bug', 'stack trace'],
  accents: [C.orange, C.orangeSoft, C.blueLight],
  defaultLogo: 'top-left',
  sample: 'Why Bugs Are Called Bugs',
  sampleSubtitle: 'The story behind the word.',
  compose(ctx) {
    const { w, h, lc } = ctx;
    const s = Math.min(w, h);
    const c = ctx.content;
    const land = lc === 'landscape';
    const consoleEnd = !ctx.alt;
    let region: Box;
    let con: Box;
    if (land) {
      const tw = c.w * 0.53;
      const cw = w * 0.42;
      con = { x: consoleEnd ? w - cw - s * 0.05 : s * 0.05, y: h * 0.21, w: cw, h: h * 0.58 };
      region = { x: consoleEnd ? c.x : c.x + c.w - tw, y: c.y, w: tw, h: c.h };
    } else if (lc === 'tall') {
      region = { x: c.x, y: c.y, w: c.w, h: c.h * 0.48 };
      con = { x: c.x - w * 0.02, y: c.y + c.h * 0.55, w: c.w + w * 0.04, h: c.h * 0.45 };
    } else {
      region = { x: c.x, y: c.y, w: c.w, h: c.h * (lc === 'square' ? 0.48 : 0.5) };
      con = { x: c.x, y: c.y + region.h + s * 0.05, w: c.w, h: c.h - region.h - s * 0.05 };
    }
    region = clearLogo(ctx, region);
    const st = stack(ctx, region);
    const lines = ['$ npm run dev', '> compiling app', ' ', '    at render (app.js:12)', '    at main (index.js:4)', '$ '];
    const errIdx = 2;
    const term = terminalPanel('console', con, 0, s, lines, [ctx.accent === C.orange ? C.blueLight : ctx.accent, C.cream], { cols: 17.5 });
    const { fs, inner } = term;
    const errY = inner.y + errIdx * fs * 1.7 - fs * 0.35;
    const errBand: Box = { x: con.x, y: errY, w: con.w, h: fs * 1.7 };
    const bug = fs * 3;
    return {
      tone: 'dark',
      layers: compact([
        bg('bg', w, h, ctx.background ?? linear(170, C.night2, C.night)),
        pattern('scan', { x: 0, y: 0, w, h }, 'scanlines', [C.night], 1, { gap: Math.max(3, Math.round(s / 160)), alpha: 0.35 }, { name: 'Scanlines' }),
        ellipse('alarm', { x: con.x + con.w * 0.1, y: errY - con.h * 0.5, w: con.w * 0.9, h: con.h }, radial(0.5, 0.5, 0.5, rgba(C.orange, 0.22), rgba(C.orange, 0)), { name: 'Error glow' }),
        ...term.layers,
        rect('err-band', errBand, rgba(C.orange, 0.16), { name: 'Error highlight' }),
        rect('err-edge', { x: con.x, y: errY, w: Math.max(3, s * 0.008), h: fs * 1.7 }, C.orange, { name: 'Error marker' }),
        text('err-line', ctx.avoidLogo({ x: inner.x, y: errY, w: inner.w - bug * 1.1, h: fs * 1.7 }), '✖ TypeError: x is undefined', {
          name: 'Error line',
          role: 'decor',
          font: 'mono',
          weight: 700,
          maxSize: Math.round(fs),
          minSize: Math.round(fs * 0.55),
          tracking: 0,
          color: C.orange,
          valign: 'middle',
          maxLines: 1,
        }),
        ...bugGlyph('bug', con.x + con.w - bug * 0.85, errY + fs * 0.85, bug, C.orange, C.night2),
        ...labelLayers(ctx, st.title.x, st.labelY, 'Debugging', { star: C.orange }),
        titleLayer(ctx, st.title, {
          font: ctx.fontAlt ? 'mono' : 'sans',
          weight: ctx.fontAlt ? 700 : 800,
          tracking: ctx.fontAlt ? -0.06 : -0.045,
          mode: ctx.fontAlt ? 'underline' : 'box',
          emphColor: ctx.accent,
          boxText: C.night,
          max: land ? 0.18 : 0.15,
          isolate: ctx.alt,
        }),
        subtitleLayer(ctx, st.sub),
      ]),
    };
  },
};

// ------------------------------------------------------------------ 30. Programming Tutorial

const programmingTutorial: TemplateDef = {
  id: 'programming-tutorial',
  name: 'Programming Tutorial',
  category: 'Developer',
  collections: ['devfoundy', 'educational', 'academy'],
  description: 'A TUTORIAL step badge, a giant code-bracket glyph and a clear lesson title on brand blue or paper.',
  tags: ['tutorial', 'lesson', 'beginner', 'brackets', 'education'],
  accents: [C.orange, C.orangeSoft, SCHOOL.programming],
  defaultLogo: 'top-left',
  sample: 'Learn Python in One Lesson',
  sampleSubtitle: 'Variables, loops and functions.',
  compose(ctx) {
    const { w, h, lc } = ctx;
    const s = Math.min(w, h);
    const c = ctx.content;
    const paper = ctx.fontAlt;
    const glyph = paper ? '{ }' : '</>';
    const glyphEnd = !ctx.alt;
    let region: Box;
    let g: Box;
    if (lc === 'landscape') {
      const tw = c.w * 0.56;
      region = { x: glyphEnd ? c.x : c.x + c.w - tw, y: c.y, w: tw, h: c.h };
      const gw = c.w - tw - s * 0.04;
      g = { x: glyphEnd ? c.x + tw + s * 0.06 : c.x - s * 0.02, y: c.y + c.h * 0.12, w: gw, h: c.h * 0.76 };
    } else if (lc === 'tall') {
      g = { x: c.x, y: c.y + c.h * 0.02, w: c.w, h: c.h * 0.32 };
      region = { x: c.x, y: c.y + c.h * 0.4, w: c.w, h: c.h * 0.6 };
    } else {
      const gh = c.h * (lc === 'square' ? 0.36 : 0.38);
      g = { x: c.x + c.w * 0.25, y: c.y, w: c.w * 0.75, h: gh };
      region = { x: c.x, y: c.y + gh + s * 0.05, w: c.w, h: c.h - gh - s * 0.05 };
      if (ctx.alt) {
        g = { ...g, x: c.x, y: c.y + c.h - gh };
        region = { x: c.x, y: c.y, w: c.w, h: c.h - gh - s * 0.05 };
      }
    }
    region = clearLogo(ctx, region);
    const badgeFs = Math.round(s * 0.03);
    const badgeH = badgeFs * 2;
    const label = (ctx.label || 'Tutorial').toUpperCase();
    const badgeW = Math.min(region.w, badgeFs * (label.length * 0.82 + 2.4));
    const badge = ctx.avoidLogo({ x: region.x, y: region.y, w: badgeW, h: badgeH });
    const titleRegion = { x: region.x, y: badge.y + badgeH + s * 0.03, w: region.w, h: region.y + region.h - (badge.y + badgeH + s * 0.03) };
    const st = stack(ctx, titleRegion, { label: false });
    const ink = paper ? C.ink : C.cream;
    const glyphColor = paper ? C.blue : C.cream;
    const disc = Math.min(g.w, g.h) * 1.05;
    const stepY = badge.y + badgeH / 2 - s * 0.007;
    const stepX = badge.x + badge.w + s * 0.03;
    const showSteps = stepX + s * 0.1 < region.x + region.w;
    return {
      tone: paper ? 'light' : 'dark',
      layers: compact([
        bg('bg', w, h, ctx.background ?? (paper ? linear(170, C.paper, '#f6e9dc') : linear(155, C.blue, C.band))),
        pattern('dots', { x: 0, y: 0, w, h }, 'dots', [paper ? rgba(C.ink, 0.1) : rgba(C.cream, 0.12)], 1, { step: Math.round(s / 22), r: s * 0.0022, fade: glyphEnd ? 'right' : 'left' }, { name: 'Dot grid' }),
        ellipse('disc', { x: g.x + g.w / 2 - disc / 2, y: g.y + g.h / 2 - disc / 2, w: disc, h: disc }, paper ? rgba(C.blue, 0.08) : rgba(C.blueLight, 0.14), { name: 'Glyph disc' }),
        pattern('glyph-shadow', { x: g.x + s * 0.012, y: g.y + s * 0.016, w: g.w, h: g.h }, 'brackets', [paper ? rgba(C.blue, 0.18) : rgba(C.night, 0.35)], 1, { glyph }, { name: 'Glyph shadow' }),
        pattern('glyph', g, 'brackets', [glyphColor], 1, { glyph }, { name: 'Code glyph' }),
        rect('badge', badge, ctx.accent, { name: 'Step badge', radius: badgeH / 2 }),
        text('label', badge, `✱ ${label}`, {
          name: 'Label',
          role: 'label',
          font: 'mono',
          weight: 700,
          maxSize: badgeFs,
          minSize: Math.round(badgeFs * 0.7),
          tracking: 0.18,
          color: C.night,
          align: 'center',
          valign: 'middle',
          maxLines: 1,
        }),
        ...(showSteps
          ? [0, 1, 2].map((i) =>
              ellipse(`step${i}`, { x: stepX + i * s * 0.032, y: stepY, w: s * 0.016, h: s * 0.016 }, i === 0 ? ctx.accent : 'rgba(0,0,0,0)', {
                name: 'Step marker',
                stroke: { color: paper ? rgba(C.ink, 0.45) : rgba(C.cream, 0.6), width: Math.max(1.5, s * 0.0028) },
              }),
            )
          : []),
        titleLayer(ctx, st.title, {
          color: ink,
          font: paper ? 'grotesk' : 'sans',
          weight: paper ? 700 : 800,
          mode: paper ? 'underline' : 'color',
          emphColor: paper ? C.orange : ctx.accent,
          max: lc === 'landscape' ? 0.18 : 0.15,
          isolate: ctx.alt,
          valign: lc === 'landscape' ? 'middle' : 'top',
        }),
        subtitleLayer(ctx, st.sub, paper ? { color: C.inkSoft, opacity: 1 } : {}),
      ]),
    };
  },
};

// ------------------------------------------------------------------ 31. Open Source

const openSource: TemplateDef = {
  id: 'open-source',
  name: 'Open Source',
  category: 'Developer',
  collections: ['devfoundy'],
  description: 'A git branch graph of commits, forks and merges sweeping across a faint hex backdrop.',
  tags: ['open source', 'git', 'branches', 'commits', 'community'],
  accents: [C.orange, SCHOOL.programming, C.blueLight],
  defaultLogo: 'top-right',
  sample: 'How Open Source Works',
  sampleSubtitle: 'Fork it, fix it, merge it.',
  compose(ctx) {
    const { w, h, lc } = ctx;
    const s = Math.min(w, h);
    const c = ctx.content;
    const land = lc === 'landscape';
    const vertical = land && ctx.alt;
    // graph area in the "along/across" frame; map() turns (t, lane) into canvas coords
    let area: Box;
    let region: Box;
    if (vertical) {
      area = { x: w * 0.62, y: ctx.logo.y + ctx.logo.h + s * 0.02, w: w * 0.3, h: h * 1.1 };
      region = { x: c.x, y: c.y, w: c.w * 0.56, h: c.h };
    } else if (land) {
      area = { x: -w * 0.03, y: h * 0.62, w: w * 1.06, h: h * 0.3 };
      region = { x: c.x, y: c.y, w: c.w * 0.82, h: h * 0.58 - c.y };
    } else if (ctx.alt) {
      const ah = lc === 'tall' ? c.h * 0.3 : h * 0.3;
      area = { x: -w * 0.03, y: Math.max(c.y, ctx.logo.y + ctx.logo.h) + s * 0.04, w: w * 1.06, h: ah };
      const ry = area.y + ah + s * 0.08;
      region = { x: c.x, y: ry, w: c.w, h: c.y + c.h - ry };
    } else {
      const ah = lc === 'tall' ? c.h * 0.3 : h * 0.28;
      area = { x: -w * 0.03, y: (lc === 'tall' ? c.y + c.h : h - c.y * 0.6) - ah, w: w * 1.06, h: ah };
      region = { x: c.x, y: c.y, w: c.w, h: area.y - s * 0.06 - c.y };
    }
    region = clearLogo(ctx, region);
    const st = stack(ctx, region);
    const map = (t: number, lane: number): [number, number] =>
      vertical ? [area.x + area.w * (0.35 + lane * 0.33), area.y + t * area.h] : [area.x + t * area.w, area.y + area.h * (0.62 - lane * 0.5)];
    // lanes: 0 = main, 1 = feature (up/right), -0.62 = fix (down/left)
    const lanes = [
      { id: 'main', lane: 0, from: 0, to: 1, color: ctx.accent },
      { id: 'feature', lane: 1, from: 0.16, to: 0.6, color: C.blueLight },
      { id: 'fix', lane: -0.62, from: 0.5, to: 0.86, color: ctx.accent === SCHOOL.programming ? C.orangeSoft : SCHOOL.programming },
    ];
    const lw = Math.max(3, s * 0.009);
    const full = { x: 0, y: 0, w, h };
    const norm = (pts: [number, number][]) => pts.flatMap(([x, y]) => [x / w, y / h]);
    const curve = (t0: number, l0: number, t1: number, l1: number): [number, number][] => {
      const out: [number, number][] = [];
      for (let i = 0; i <= 10; i++) {
        const u = i / 10;
        const e = u * u * (3 - 2 * u);
        out.push(map(t0 + (t1 - t0) * u, l0 + (l1 - l0) * e));
      }
      return out;
    };
    const paths: Layer[] = [];
    for (const L of lanes) {
      if (L.lane === 0) {
        paths.push(line('branch-main', full, norm([map(0, 0), map(1, 0)]), L.color, lw, { name: 'Branch main' }));
        continue;
      }
      const fork = 0.07;
      const pts = [...curve(L.from, 0, L.from + fork, L.lane), ...curve(L.to - fork, L.lane, L.to, 0)];
      paths.push(line(`branch-${L.id}`, full, norm(pts), L.color, lw, { name: `Branch ${L.id}` }));
    }
    const commits: Layer[] = [];
    const r = s * 0.022;
    const mainTs = [0.06, 0.14, 0.26, 0.38, 0.6, 0.72, 0.86, 0.95];
    const addCommit = (id: string, t: number, lane: number, color: string, filled: boolean, big = false) => {
      const [x, y] = map(t, lane);
      const rr = big ? r * 1.55 : r;
      commits.push(
        ellipse(id, { x: x - rr, y: y - rr, w: rr * 2, h: rr * 2 }, filled ? color : C.night, {
          name: big ? 'Merge commit' : 'Commit',
          stroke: { color, width: lw * 0.85 },
          shadow: big ? { color: rgba(color, 0.8), blur: s * 0.04, x: 0, y: 0 } : undefined,
        }),
      );
    };
    mainTs.forEach((t, i) => addCommit(`c-main${i}`, t, 0, lanes[0].color, true, t === 0.6));
    [0.28, 0.38, 0.48].forEach((t, i) => addCommit(`c-feat${i}`, t, 1, lanes[1].color, false));
    [0.62, 0.74].forEach((t, i) => addCommit(`c-fix${i}`, t, -0.62, lanes[2].color, false));
    const tagFs = Math.round(s * 0.026);
    const [tx, ty] = map(vertical ? 0.08 : 0.2, 1);
    const tagBox = ctx.avoidLogo(vertical ? { x: tx + r * 1.8, y: ty - tagFs, w: w - tx - r * 1.8 - s * 0.02, h: tagFs * 2 } : { x: tx - r, y: ty - r * 2 - tagFs * 2.1, w: tagFs * 9, h: tagFs * 1.8 });
    return {
      tone: 'dark',
      layers: compact([
        bg('bg', w, h, ctx.background ?? linear(200, C.indigoDeep, C.night)),
        pattern('hex', { x: 0, y: 0, w, h }, 'hex', [rgba(C.indigo, 0.12), rgba(C.indigo, 0.35)], ctx.seed, { r: Math.round(s * 0.055), line: Math.max(1, s * 0.0016), fill: 0.04, fade: 'radial' }, { name: 'Hex backdrop' }),
        ellipse('glow', vertical ? { x: area.x - area.w * 0.6, y: -h * 0.1, w: area.w * 2.2, h: h * 1.2 } : { x: -w * 0.1, y: area.y - area.h, w: w * 1.2, h: area.h * 3 }, radial(0.5, 0.5, 0.5, rgba(C.indigo, 0.18), rgba(C.indigo, 0)), { name: 'Glow' }),
        ...paths,
        ...commits,
        text('branch-tag', tagBox, 'feature/docs', { name: 'Branch tag', role: 'decor', font: 'mono', weight: 600, maxSize: tagFs, minSize: Math.round(tagFs * 0.6), tracking: 0.04, color: C.blueLight, valign: 'middle', maxLines: 1 }),
        ...labelLayers(ctx, st.title.x, st.labelY, 'Open source'),
        titleLayer(ctx, st.title, {
          font: ctx.fontAlt ? 'grotesk' : 'sans',
          weight: ctx.fontAlt ? 700 : 800,
          mode: ctx.fontAlt ? 'serif' : 'color',
          emphColor: ctx.fontAlt ? C.blueLight : ctx.accent,
          emphWeight: ctx.fontAlt ? 500 : undefined,
          max: land ? 0.2 : 0.15,
          isolate: ctx.alt,
        }),
        subtitleLayer(ctx, st.sub),
      ]),
    };
  },
};

// ------------------------------------------------------------------ 32. System Design

const systemDesign: TemplateDef = {
  id: 'system-design',
  name: 'System Design',
  category: 'Developer',
  collections: ['devfoundy', 'academy'],
  description: 'Blueprint sheet: brand blue with a faint drafting grid, white-stroke system diagram, mono title block and a cream title.',
  tags: ['system design', 'blueprint', 'architecture', 'diagram', 'mono'],
  accents: [C.orangeSoft, C.orange, C.blueLight],
  defaultLogo: 'top-right',
  sample: 'Designing a Chat App',
  sampleSubtitle: 'Servers, queues and databases.',
  compose(ctx) {
    const { w, h, lc } = ctx;
    const s = Math.min(w, h);
    const c = ctx.content;
    const land = lc === 'landscape';
    const mirror = land && ctx.alt;
    let region: Box;
    let diag: Box;
    if (land) {
      const tw = c.w * 0.5;
      region = { x: mirror ? c.x + c.w - tw : c.x, y: c.y, w: tw, h: c.h * 0.8 };
      diag = { x: mirror ? -w * 0.02 : w * 0.5, y: h * 0.1, w: w * 0.52, h: h * 0.66 };
    } else if (lc === 'tall') {
      region = { x: c.x, y: c.y, w: c.w, h: c.h * 0.46 };
      diag = { x: -w * 0.04, y: c.y + c.h * 0.5, w: w * 1.08, h: c.h * 0.36 };
    } else {
      region = { x: c.x, y: ctx.alt ? c.y + c.h * 0.5 : c.y, w: c.w, h: c.h * 0.46 };
      diag = { x: -w * 0.04, y: ctx.alt ? c.y : c.y + c.h * 0.5, w: w * 1.08, h: c.h * 0.4 };
    }
    region = clearLogo(ctx, region);
    const st = stack(ctx, region);
    const cream = C.cream;
    const fs = Math.round(s * 0.022);
    const rowH = fs * 1.9;
    const blockW = Math.min(c.w * (land ? 0.34 : 0.6), fs * 22);
    const blockH = rowH * 3;
    const block: Box = land
      ? { x: mirror ? c.x : c.x + c.w - blockW, y: c.y + c.h - blockH, w: blockW, h: blockH }
      : lc === 'tall'
        ? { x: c.x + c.w - blockW, y: c.y + c.h - blockH, w: blockW, h: blockH }
        : ctx.alt
          ? { x: c.x + c.w - blockW, y: diag.y + diag.h + s * 0.015, w: blockW, h: blockH }
          : { x: c.x + c.w - blockW, y: c.y + c.h - blockH, w: blockW, h: blockH };
    const rowsTxt: [string, string][] = [
      ['DWG', 'SYSTEM OVERVIEW'],
      ['SCALE', 'NTS'],
      ['SHEET', 'A1'],
    ];
    const keyW = fs * 6;
    const bl = Math.max(1.5, s * 0.0028);
    const dimY = st.title.y - s * 0.03;
    return {
      tone: 'dark',
      layers: compact([
        bg('bg', w, h, ctx.background ?? radial(0.55, 0.45, 0.85, C.blue, C.band)),
        pattern('grid-fine', { x: 0, y: 0, w, h }, 'grid', [rgba(cream, 0.06)], 1, { cell: Math.round(s / 32), line: 1 }, { name: 'Fine grid' }),
        pattern('grid', { x: 0, y: 0, w, h }, 'grid', [rgba(cream, 0.13)], 1, { cell: Math.round(s / 8), line: Math.max(1, s * 0.0016) }, { name: 'Major grid' }),
        pattern('diagram', diag, 'diagram', [ctx.accent, cream], ctx.seed, { cols: land ? 3 : lc === 'tall' ? 3 : 4, rows: land ? 3 : 2, line: Math.max(1.5, s * 0.0032), dashed: !ctx.fontAlt, nodeFill: rgba(cream, 0.05) }, { name: 'System diagram' }),
        pattern('frame', inset(c, -s * 0.025), 'frame', [rgba(cream, 0.5)], 1, { len: 0.05, line: Math.max(1.5, s * 0.003) }, { name: 'Sheet corners' }),
        land && rect('scrim', { x: mirror ? w * 0.44 : 0, y: 0, w: w * 0.56, h }, mirror ? linear(270, rgba(C.blue, 0.9), rgba(C.blue, 0)) : linear(90, rgba(C.blue, 0.9), rgba(C.blue, 0)), { name: 'Scrim' }),
        line('dim', { x: st.title.x, y: dimY - s * 0.012, w: Math.min(st.title.w, s * 0.5), h: s * 0.024 }, [0, 0, 0, 1, 0, 0.5, 1, 0.5, 1, 0, 1, 1], rgba(cream, 0.55), bl, { name: 'Dimension line' }),
        rect('block', block, rgba(C.band, 0.85), { name: 'Title block', stroke: { color: rgba(cream, 0.7), width: bl } }),
        rect('block-split', { x: block.x + keyW, y: block.y, w: bl, h: block.h }, rgba(cream, 0.5), { name: 'Title block rule' }),
        rect('block-r1', { x: block.x, y: block.y + rowH, w: block.w, h: bl }, rgba(cream, 0.5), { name: 'Title block rule' }),
        rect('block-r2', { x: block.x, y: block.y + rowH * 2, w: block.w, h: bl }, rgba(cream, 0.5), { name: 'Title block rule' }),
        ...rowsTxt.flatMap(([k, v], i) => [
          text(`block-k${i}`, ctx.avoidLogo({ x: block.x + fs * 0.6, y: block.y + i * rowH, w: keyW - fs * 0.8, h: rowH }), k, { name: 'Title block key', role: 'decor', font: 'mono', weight: 500, maxSize: Math.round(fs * 0.85), minSize: Math.round(fs * 0.5), tracking: 0.14, color: rgba(cream, 0.6), valign: 'middle', maxLines: 1 }),
          text(`block-v${i}`, ctx.avoidLogo({ x: block.x + keyW + fs * 0.6, y: block.y + i * rowH, w: block.w - keyW - fs * 1.2, h: rowH }), v, { name: 'Title block value', role: 'decor', font: 'mono', weight: 600, maxSize: fs, minSize: Math.round(fs * 0.5), tracking: 0.1, color: cream, valign: 'middle', maxLines: 1 }),
        ]),
        ...labelLayers(ctx, st.title.x, st.labelY, 'System design', { star: ctx.accent }),
        titleLayer(ctx, { ...st.title, y: st.title.y + s * 0.01, h: st.title.h - s * 0.01 }, {
          color: cream,
          font: ctx.fontAlt ? 'mono' : 'sans',
          weight: ctx.fontAlt ? 700 : 800,
          tracking: ctx.fontAlt ? -0.06 : -0.04,
          mode: ctx.fontAlt ? 'underline' : 'color',
          emphColor: ctx.accent,
          max: land ? 0.16 : 0.15,
          isolate: ctx.alt,
        }),
        subtitleLayer(ctx, st.sub),
      ]),
    };
  },
};

export const templates: TemplateDef[] = [codeEditor, githubInspired, developerWorkspace, softwareArchitecture, debugging, programmingTutorial, openSource, systemDesign];
