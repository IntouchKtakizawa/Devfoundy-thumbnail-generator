/**
 * Procedural visual asset library. Every element is drawn with Canvas2D from a seed: no external images,
 * so every bundled visual is original and renders identically in the editor, previews and exports.
 */
import { FONT } from '../../brand/tokens';
import { mulberry32, rgba, mix, type Rng } from '../../core/util';

export type Params = Record<string, number | string | boolean>;
export type PatternFn = (ctx: CanvasRenderingContext2D, w: number, h: number, colors: string[], rng: Rng, p: Params) => void;

const num = (p: Params, k: string, d: number) => (typeof p[k] === 'number' ? (p[k] as number) : d);
const str = (p: Params, k: string, d: string) => (typeof p[k] === 'string' ? (p[k] as string) : d);
const bool = (p: Params, k: string, d: boolean) => (typeof p[k] === 'boolean' ? (p[k] as boolean) : d);

function fadeMask(ctx: CanvasRenderingContext2D, w: number, h: number, mode: string) {
  if (mode === 'none') return;
  ctx.save();
  ctx.globalCompositeOperation = 'destination-in';
  let g: CanvasGradient;
  if (mode === 'radial') {
    g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.max(w, h) * 0.6);
  } else if (mode === 'bottom') {
    g = ctx.createLinearGradient(0, 0, 0, h);
  } else if (mode === 'top') {
    g = ctx.createLinearGradient(0, h, 0, 0);
  } else if (mode === 'right') {
    g = ctx.createLinearGradient(0, 0, w, 0);
  } else {
    g = ctx.createLinearGradient(w, 0, 0, 0);
  }
  if (mode === 'radial') {
    g.addColorStop(0, 'rgba(0,0,0,1)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
  } else {
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(0,0,0,1)');
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

/** Patterns are drawn on a scratch layer when they need masking so masks never erase the scene below. */
function withMask(fn: PatternFn): PatternFn {
  return (ctx, w, h, colors, rng, p) => {
    const mode = str(p, 'fade', 'none');
    if (mode === 'none' || typeof document === 'undefined') return fn(ctx, w, h, colors, rng, p);
    const scale = Math.max(1, Math.min(2, (ctx.getTransform().a || 1)));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.ceil(w * scale));
    c.height = Math.max(1, Math.ceil(h * scale));
    const x = c.getContext('2d');
    if (!x) return;
    x.scale(scale, scale);
    fn(x, w, h, colors, rng, p);
    fadeMask(x, w, h, mode);
    ctx.drawImage(c, 0, 0, w, h);
  };
}

const grid: PatternFn = (ctx, w, h, colors, _rng, p) => {
  const cell = num(p, 'cell', 64);
  const lw = num(p, 'line', 1.2);
  ctx.strokeStyle = colors[0];
  ctx.lineWidth = lw;
  if (bool(p, 'glow', false)) {
    ctx.shadowColor = colors[0];
    ctx.shadowBlur = 8;
  }
  ctx.beginPath();
  for (let x = (w % cell) / 2; x <= w; x += cell) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
  }
  for (let y = (h % cell) / 2; y <= h; y += cell) {
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
  }
  ctx.stroke();
  if (bool(p, 'nodes', false)) {
    ctx.shadowBlur = 0;
    ctx.fillStyle = colors[1] ?? colors[0];
    for (let x = (w % cell) / 2; x <= w; x += cell)
      for (let y = (h % cell) / 2; y <= h; y += cell) {
        ctx.fillRect(x - lw * 1.5, y - lw * 1.5, lw * 3, lw * 3);
      }
  }
};

const perspectiveGrid: PatternFn = (ctx, w, h, colors, _rng, p) => {
  const horizon = num(p, 'horizon', 0.45) * h;
  const lines = num(p, 'lines', 22);
  const vx = w / 2;
  ctx.strokeStyle = colors[0];
  ctx.lineWidth = num(p, 'line', 1.6);
  ctx.shadowColor = colors[0];
  ctx.shadowBlur = bool(p, 'glow', true) ? 10 : 0;
  ctx.beginPath();
  for (let i = -lines; i <= lines; i++) {
    const bx = vx + (i / lines) * w * 1.8;
    ctx.moveTo(vx + (i / lines) * w * 0.05, horizon);
    ctx.lineTo(bx, h);
  }
  for (let k = 1; k < 16; k++) {
    const t = Math.pow(k / 16, 2.1);
    const y = horizon + t * (h - horizon);
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
  }
  ctx.stroke();
  ctx.shadowBlur = 0;
  const g = ctx.createLinearGradient(0, horizon - h * 0.02, 0, horizon + h * 0.25);
  g.addColorStop(0, colors[1] ?? 'rgba(0,0,0,0.9)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, horizon - h * 0.02, w, h * 0.27);
};

const circuit: PatternFn = (ctx, w, h, colors, rng, p) => {
  const cell = num(p, 'cell', 28);
  const count = num(p, 'traces', Math.round((w * h) / 9000));
  ctx.lineWidth = num(p, 'line', 2);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const cols = Math.floor(w / cell);
  const rows = Math.floor(h / cell);
  for (let t = 0; t < count; t++) {
    let cx = Math.floor(rng() * cols);
    let cy = Math.floor(rng() * rows);
    const col = colors[t % Math.max(1, colors.length - (colors.length > 2 ? 1 : 0))] ?? colors[0];
    ctx.strokeStyle = col;
    ctx.globalAlpha = 0.35 + rng() * 0.65;
    ctx.beginPath();
    ctx.moveTo(cx * cell, cy * cell);
    let dir = Math.floor(rng() * 4);
    const len = 3 + Math.floor(rng() * 9);
    for (let s = 0; s < len; s++) {
      if (rng() < 0.35) dir = (dir + (rng() < 0.5 ? 1 : 3)) % 4;
      const diag = rng() < 0.2;
      cx += [1, 0, -1, 0][dir] + (diag ? [0, 1, 0, -1][dir] : 0);
      cy += [0, 1, 0, -1][dir] + (diag ? [1, 0, -1, 0][dir] : 0);
      ctx.lineTo(cx * cell, cy * cell);
    }
    ctx.stroke();
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(cx * cell, cy * cell, ctx.lineWidth * 2.2, 0, Math.PI * 2);
    ctx.fill();
    if (rng() < 0.3) {
      ctx.strokeRect(cx * cell - cell * 0.6, cy * cell - cell * 0.6, cell * 1.2, cell * 1.2);
    }
  }
  ctx.globalAlpha = 1;
  // chips
  const chips = num(p, 'chips', 2);
  for (let i = 0; i < chips; i++) {
    const cw = cell * (3 + Math.floor(rng() * 3));
    const x = Math.floor(rng() * (w - cw));
    const y = Math.floor(rng() * (h - cw));
    ctx.fillStyle = rgba(colors[0], 0.12);
    ctx.strokeStyle = colors[0];
    ctx.fillRect(x, y, cw, cw);
    ctx.strokeRect(x, y, cw, cw);
    for (let k = 1; k < 4; k++) {
      const o = (cw / 4) * k;
      ctx.beginPath();
      ctx.moveTo(x + o, y);
      ctx.lineTo(x + o, y - cell * 0.5);
      ctx.moveTo(x + o, y + cw);
      ctx.lineTo(x + o, y + cw + cell * 0.5);
      ctx.moveTo(x, y + o);
      ctx.lineTo(x - cell * 0.5, y + o);
      ctx.moveTo(x + cw, y + o);
      ctx.lineTo(x + cw + cell * 0.5, y + o);
      ctx.stroke();
    }
  }
};

const binary: PatternFn = (ctx, w, h, colors, rng, p) => {
  const size = num(p, 'size', 22);
  ctx.font = `600 ${size}px ${FONT.mono}`;
  ctx.textBaseline = 'top';
  const colW = size * 0.95;
  const rowH = size * 1.25;
  for (let x = 0; x < w; x += colW) {
    const colAlpha = 0.25 + rng() * 0.75;
    const head = rng() * h;
    for (let y = 0; y < h; y += rowH) {
      if (rng() < num(p, 'gap', 0.12)) continue;
      const d = Math.abs(y - head) / h;
      ctx.globalAlpha = Math.max(0.06, colAlpha * (1 - d));
      ctx.fillStyle = rng() < 0.08 ? (colors[1] ?? colors[0]) : colors[0];
      ctx.fillText(rng() < 0.5 ? '0' : '1', x, y);
    }
  }
  ctx.globalAlpha = 1;
};

const geometry: PatternFn = (ctx, w, h, colors, rng, p) => {
  const n = num(p, 'count', 9);
  ctx.lineWidth = num(p, 'line', 2.5);
  for (let i = 0; i < n; i++) {
    const c = colors[i % colors.length];
    const x = rng() * w;
    const y = rng() * h;
    const s = (0.04 + rng() * 0.14) * Math.min(w, h);
    const filled = rng() < num(p, 'fill', 0.35);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rng() * Math.PI);
    ctx.beginPath();
    const kind = Math.floor(rng() * 4);
    if (kind === 0) ctx.arc(0, 0, s, 0, Math.PI * 2);
    else if (kind === 1) ctx.rect(-s, -s, s * 2, s * 2);
    else if (kind === 2) {
      ctx.moveTo(0, -s);
      ctx.lineTo(s * 0.9, s * 0.6);
      ctx.lineTo(-s * 0.9, s * 0.6);
      ctx.closePath();
    } else {
      ctx.moveTo(-s * 1.4, 0);
      ctx.lineTo(s * 1.4, 0);
    }
    if (filled && kind !== 3) {
      ctx.fillStyle = rgba(c, 0.85);
      ctx.fill();
    } else {
      ctx.strokeStyle = c;
      ctx.stroke();
    }
    ctx.restore();
  }
};

const mesh: PatternFn = (ctx, w, h, colors, rng, p) => {
  const blobs = num(p, 'blobs', 5);
  ctx.globalCompositeOperation = str(p, 'blend', 'screen') as GlobalCompositeOperation;
  for (let i = 0; i < blobs; i++) {
    const c = colors[i % colors.length];
    const x = (0.1 + rng() * 0.8) * w;
    const y = (0.1 + rng() * 0.8) * h;
    const r = (0.35 + rng() * 0.45) * Math.max(w, h);
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rgba(c, num(p, 'strength', 0.75)));
    g.addColorStop(1, rgba(c, 0));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }
  ctx.globalCompositeOperation = 'source-over';
};

const CODE_SNIPPETS: string[][] = [
  ['function build(idea) {', '  const plan = design(idea);', '  for (const step of plan) {', '    ship(step);', '  }', '  return learn(plan);', '}'],
  ['async function fetchData(url) {', '  const res = await fetch(url);', '  if (!res.ok) throw new Error(res.status);', '  return res.json();', '}'],
  ['def binary(n):', '    bits = []', '    while n > 0:', '        bits.append(n % 2)', '        n //= 2', '    return bits[::-1]'],
  ['const key = await crypto.subtle', '  .generateKey(ALGO, true, USAGES);', 'const data = encode(message);', 'const out = await encrypt(key, data);'],
  ['for (let i = 0; i < nodes.length; i++) {', '  const z = weights[i] * input + bias;', '  output[i] = relu(z);', '}', 'return softmax(output);'],
  ['git checkout -b feature/thumbnail', 'git add .', 'git commit -m "ship it"', 'git push origin HEAD'],
];
const KEYWORDS = new Set(['function', 'const', 'let', 'for', 'return', 'async', 'await', 'if', 'throw', 'new', 'def', 'while', 'of', 'git']);

const code: PatternFn = (ctx, w, h, colors, rng, p) => {
  const lines = CODE_SNIPPETS[num(p, 'snippet', Math.floor(rng() * CODE_SNIPPETS.length)) % CODE_SNIPPETS.length];
  const chrome = bool(p, 'chrome', true);
  const bg = str(p, 'bg', '#141318');
  const r = Math.min(w, h) * 0.04;
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(0, 0, w, h, r);
  ctx.fill();
  ctx.strokeStyle = rgba('#ffffff', 0.08);
  ctx.lineWidth = 1.5;
  ctx.stroke();
  let top = 0;
  if (chrome) {
    const bar = Math.max(18, h * 0.11);
    top = bar;
    ['#ff5f57', '#febc2e', '#28c840'].forEach((c, i) => {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(bar * 0.6 + i * bar * 0.55, bar / 2, bar * 0.16, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.fillStyle = rgba('#ffffff', 0.45);
    ctx.font = `500 ${bar * 0.38}px ${FONT.mono}`;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'right';
    ctx.fillText(str(p, 'file', 'main.ts'), w - bar * 0.5, bar / 2);
    ctx.textAlign = 'left';
    ctx.fillStyle = rgba('#ffffff', 0.06);
    ctx.fillRect(0, bar, w, 1);
  }
  const avail = h - top;
  const lh = Math.min(avail / (lines.length + 1.2), w / 18);
  const fs = lh * 0.62;
  ctx.font = `500 ${fs}px ${FONT.mono}`;
  ctx.textBaseline = 'middle';
  const kw = colors[0];
  const strc = colors[1] ?? '#c7db7b';
  const base = colors[2] ?? '#e7e3f2';
  lines.forEach((line, i) => {
    const y = top + lh * (i + 1);
    ctx.fillStyle = rgba('#ffffff', 0.25);
    ctx.fillText(String(i + 1).padStart(2, '0'), lh * 0.45, y);
    let x = lh * 0.45 + fs * 2.2;
    for (const tok of line.split(/(\s+|[(){}[\].,;:=*+<>!-])/)) {
      if (!tok) continue;
      if (KEYWORDS.has(tok)) ctx.fillStyle = kw;
      else if (/^["'`].*/.test(tok) || /^\d+$/.test(tok)) ctx.fillStyle = strc;
      else if (/^[(){}[\]]$/.test(tok)) ctx.fillStyle = rgba(base, 0.6);
      else ctx.fillStyle = base;
      ctx.fillText(tok, x, y);
      x += ctx.measureText(tok).width;
      if (x > w) break;
    }
  });
  if (bool(p, 'cursor', true)) {
    ctx.fillStyle = kw;
    const y = top + lh * (lines.length + 1);
    ctx.fillRect(lh * 0.45 + fs * 2.2, y - fs * 0.55, fs * 0.55, fs * 1.1);
  }
};

const window_: PatternFn = (ctx, w, h, colors, rng, p) => {
  const dark = bool(p, 'dark', true);
  const bg = dark ? '#16151b' : '#fffdf6';
  const fg = dark ? '#ffffff' : '#212023';
  const r = Math.min(w, h) * 0.05;
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(0, 0, w, h, r);
  ctx.fill();
  ctx.strokeStyle = rgba(fg, 0.12);
  ctx.lineWidth = 1.5;
  ctx.stroke();
  const bar = Math.max(14, h * 0.1);
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = rgba(fg, 0.25);
    ctx.beginPath();
    ctx.arc(bar * 0.6 + i * bar * 0.5, bar / 2, bar * 0.14, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = rgba(fg, 0.07);
  ctx.fillRect(0, bar, w, 1);
  const pad = w * 0.07;
  let y = bar + pad * 0.8;
  const layout = str(p, 'layout', 'cards');
  if (layout === 'chart') {
    const bars = 7;
    const bw = (w - pad * 2) / (bars * 1.6);
    for (let i = 0; i < bars; i++) {
      const bh = (h - y - pad) * (0.25 + rng() * 0.75);
      ctx.fillStyle = i === bars - 2 ? colors[0] : rgba(colors[1] ?? fg, 0.55);
      ctx.fillRect(pad + i * bw * 1.6, h - pad - bh, bw, bh);
    }
    return;
  }
  ctx.fillStyle = rgba(fg, 0.85);
  ctx.fillRect(pad, y, w * 0.45, h * 0.045);
  y += h * 0.09;
  ctx.fillStyle = rgba(fg, 0.25);
  ctx.fillRect(pad, y, w * 0.7, h * 0.025);
  y += h * 0.05;
  ctx.fillRect(pad, y, w * 0.55, h * 0.025);
  y += h * 0.08;
  const cards = 3;
  const cw = (w - pad * 2 - (cards - 1) * pad * 0.5) / cards;
  for (let i = 0; i < cards; i++) {
    const x = pad + i * (cw + pad * 0.5);
    ctx.fillStyle = i === 0 ? colors[0] : rgba(colors[1] ?? fg, 0.18);
    ctx.beginPath();
    ctx.roundRect(x, y, cw, Math.max(10, h - y - pad), r * 0.5);
    ctx.fill();
  }
};

const particles: PatternFn = (ctx, w, h, colors, rng, p) => {
  const n = num(p, 'count', Math.round((w * h) / 4000));
  const maxR = num(p, 'size', 3);
  for (let i = 0; i < n; i++) {
    const r = (0.3 + Math.pow(rng(), 3) * 1) * maxR;
    ctx.globalAlpha = 0.2 + rng() * 0.8;
    ctx.fillStyle = colors[i % colors.length];
    ctx.shadowColor = ctx.fillStyle;
    ctx.shadowBlur = r * 3;
    ctx.beginPath();
    ctx.arc(rng() * w, rng() * h, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.shadowBlur = 0;
  ctx.globalAlpha = 1;
};

const streaks: PatternFn = (ctx, w, h, colors, rng, p) => {
  const n = num(p, 'count', 9);
  const angle = (num(p, 'angle', -18) * Math.PI) / 180;
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) {
    const c = colors[i % colors.length];
    const len = (0.4 + rng() * 0.9) * w;
    const thick = 1 + rng() * num(p, 'thickness', 6);
    const x = rng() * w * 1.2 - w * 0.1;
    const y = rng() * h;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    const g = ctx.createLinearGradient(-len / 2, 0, len / 2, 0);
    g.addColorStop(0, rgba(c, 0));
    g.addColorStop(0.5, rgba(c, 0.9));
    g.addColorStop(1, rgba(c, 0));
    ctx.fillStyle = g;
    ctx.shadowColor = c;
    ctx.shadowBlur = thick * 4;
    ctx.fillRect(-len / 2, -thick / 2, len, thick);
    ctx.restore();
  }
  ctx.globalCompositeOperation = 'source-over';
};

const diagram: PatternFn = (ctx, w, h, colors, rng, p) => {
  const cols = num(p, 'cols', 4);
  const rows = num(p, 'rows', 3);
  const nodeW = (w / cols) * 0.58;
  const nodeH = (h / rows) * 0.42;
  const nodes: { x: number; y: number }[] = [];
  for (let c = 0; c < cols; c++)
    for (let r = 0; r < rows; r++) {
      if (rng() < 0.22) continue;
      nodes.push({ x: (c + 0.5) * (w / cols) + (rng() - 0.5) * w * 0.04, y: (r + 0.5) * (h / rows) });
    }
  ctx.lineWidth = num(p, 'line', 2);
  ctx.strokeStyle = rgba(colors[1] ?? colors[0], 0.7);
  ctx.setLineDash(bool(p, 'dashed', true) ? [8, 7] : []);
  for (const a of nodes) {
    const nexts = nodes.filter((b) => b.x > a.x + 1 && Math.abs(b.x - a.x) < (w / cols) * 1.5);
    for (const b of nexts.slice(0, 2)) {
      ctx.beginPath();
      ctx.moveTo(a.x + nodeW / 2, a.y);
      const mx = (a.x + nodeW / 2 + b.x - nodeW / 2) / 2;
      ctx.lineTo(mx, a.y);
      ctx.lineTo(mx, b.y);
      ctx.lineTo(b.x - nodeW / 2, b.y);
      ctx.stroke();
    }
  }
  ctx.setLineDash([]);
  nodes.forEach((n, i) => {
    const hl = i === Math.floor(nodes.length / 2);
    ctx.fillStyle = hl ? colors[0] : str(p, 'nodeFill', 'rgba(255,255,255,0.06)');
    ctx.strokeStyle = hl ? colors[0] : rgba(colors[1] ?? colors[0], 0.9);
    ctx.beginPath();
    ctx.roundRect(n.x - nodeW / 2, n.y - nodeH / 2, nodeW, nodeH, nodeH * 0.18);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = hl ? '#0d0c11' : rgba(colors[1] ?? colors[0], 0.8);
    ctx.fillRect(n.x - nodeW * 0.32, n.y - nodeH * 0.08, nodeW * 0.64 * (0.5 + rng() * 0.5), nodeH * 0.16);
  });
};

const glass: PatternFn = (ctx, w, h, colors, _rng, p) => {
  const r = num(p, 'radius', Math.min(w, h) * 0.08);
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, rgba(colors[0] ?? '#ffffff', num(p, 'alpha', 0.16)));
  g.addColorStop(1, rgba(colors[0] ?? '#ffffff', num(p, 'alpha', 0.16) * 0.3));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.roundRect(0, 0, w, h, r);
  ctx.fill();
  const s = ctx.createLinearGradient(0, 0, w, h);
  s.addColorStop(0, rgba('#ffffff', 0.55));
  s.addColorStop(0.5, rgba('#ffffff', 0.08));
  s.addColorStop(1, rgba('#ffffff', 0.25));
  ctx.strokeStyle = s;
  ctx.lineWidth = num(p, 'border', 2);
  ctx.stroke();
};

const iso: PatternFn = (ctx, w, h, colors, rng, p) => {
  const n = num(p, 'bars', 8);
  const hl = num(p, 'highlight', Math.floor(n * 0.6));
  const unit = w / (n * 1.35 + 1);
  const depth = unit * 0.5;
  const base = h - depth * 1.2;
  const shape = str(p, 'shape', 'rise');
  for (let i = 0; i < n; i++) {
    let t: number;
    if (shape === 'rise') t = 0.15 + (i / (n - 1)) * 0.85;
    else t = 0.2 + rng() * 0.8;
    const bh = t * (h - depth * 2.5);
    const x = unit * 0.6 + i * unit * 1.35;
    const front = i === hl ? colors[0] : colors[1] ?? '#9b97d6';
    // shadow
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.moveTo(x, base);
    ctx.lineTo(x + unit + depth * 1.6, base + depth * 0.2);
    ctx.lineTo(x + unit + depth * 2.2, base - depth * 0.2);
    ctx.lineTo(x + unit, base - depth * 0.5);
    ctx.fill();
    // front
    ctx.fillStyle = front;
    ctx.fillRect(x, base - bh, unit, bh);
    // side
    ctx.fillStyle = mix(front, '#000000', 0.32);
    ctx.beginPath();
    ctx.moveTo(x + unit, base - bh);
    ctx.lineTo(x + unit + depth, base - bh - depth * 0.6);
    ctx.lineTo(x + unit + depth, base - depth * 0.6);
    ctx.lineTo(x + unit, base);
    ctx.fill();
    // top
    ctx.fillStyle = mix(front, '#ffffff', 0.25);
    ctx.beginPath();
    ctx.moveTo(x, base - bh);
    ctx.lineTo(x + depth, base - bh - depth * 0.6);
    ctx.lineTo(x + unit + depth, base - bh - depth * 0.6);
    ctx.lineTo(x + unit, base - bh);
    ctx.fill();
  }
};

const halftone: PatternFn = (ctx, w, h, colors, _rng, p) => {
  const step = num(p, 'step', 18);
  const dir = str(p, 'dir', 'diag');
  ctx.fillStyle = colors[0];
  for (let y = 0; y < h + step; y += step)
    for (let x = 0; x < w + step; x += step) {
      let t: number;
      if (dir === 'radial') t = 1 - Math.hypot(x - w / 2, y - h / 2) / (Math.hypot(w, h) / 2);
      else if (dir === 'vertical') t = y / h;
      else t = (x / w + y / h) / 2;
      const r = (step / 2) * Math.max(0, Math.min(1, t)) * 0.95;
      if (r < 0.4) continue;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
};

const spotlight: PatternFn = (ctx, w, h, colors, _rng, p) => {
  const cx = num(p, 'x', 0.5) * w;
  const top = num(p, 'y', -0.1) * h;
  const spread = num(p, 'spread', 0.55) * w;
  ctx.globalCompositeOperation = 'screen';
  const g = ctx.createLinearGradient(cx, top, cx, h);
  g.addColorStop(0, rgba(colors[0], num(p, 'strength', 0.55)));
  g.addColorStop(1, rgba(colors[0], 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.04, top);
  ctx.lineTo(cx + w * 0.04, top);
  ctx.lineTo(cx + spread, h);
  ctx.lineTo(cx - spread, h);
  ctx.closePath();
  ctx.filter = `blur(${Math.round(w * 0.02)}px)`;
  ctx.fill();
  ctx.filter = 'none';
  const pool = ctx.createRadialGradient(cx, h * 0.92, 0, cx, h * 0.92, spread);
  pool.addColorStop(0, rgba(colors[1] ?? colors[0], 0.35));
  pool.addColorStop(1, rgba(colors[1] ?? colors[0], 0));
  ctx.fillStyle = pool;
  ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'source-over';
};

const neural: PatternFn = (ctx, w, h, colors, rng, p) => {
  const layers = num(p, 'layers', 4);
  const per = [3, 5, 5, 4, 2, 3];
  const pts: { x: number; y: number }[][] = [];
  for (let l = 0; l < layers; l++) {
    const k = per[l % per.length] + (l === 0 || l === layers - 1 ? 0 : Math.floor(rng() * 2));
    const col: { x: number; y: number }[] = [];
    for (let i = 0; i < k; i++) col.push({ x: ((l + 0.5) / layers) * w, y: ((i + 0.5) / k) * h });
    pts.push(col);
  }
  ctx.lineWidth = num(p, 'line', 1.5);
  for (let l = 0; l < layers - 1; l++)
    for (const a of pts[l])
      for (const b of pts[l + 1]) {
        const hot = rng() < 0.18;
        ctx.strokeStyle = hot ? rgba(colors[0], 0.9) : rgba(colors[1] ?? colors[0], 0.25);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
  const r = Math.min(w / layers, h / 6) * num(p, 'node', 0.16);
  pts.flat().forEach((n, i) => {
    ctx.fillStyle = i % 4 === 1 ? colors[0] : str(p, 'nodeFill', '#0d0c11');
    ctx.strokeStyle = colors[1] ?? colors[0];
    ctx.lineWidth = r * 0.25;
    ctx.shadowColor = colors[0];
    ctx.shadowBlur = i % 4 === 1 ? r * 2 : 0;
    ctx.beginPath();
    ctx.arc(n.x, n.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });
  ctx.shadowBlur = 0;
};

const noise: PatternFn = (ctx, w, h, colors, rng, p) => {
  const density = num(p, 'density', 0.06);
  const n = Math.round(w * h * density * 0.02);
  ctx.fillStyle = colors[0] ?? '#ffffff';
  for (let i = 0; i < n; i++) {
    ctx.globalAlpha = rng() * num(p, 'alpha', 0.5);
    ctx.fillRect(rng() * w, rng() * h, 1.4, 1.4);
  }
  ctx.globalAlpha = 1;
};

const rings: PatternFn = (ctx, w, h, colors, rng, p) => {
  const n = num(p, 'count', 6);
  const cx = num(p, 'cx', 0.5) * w;
  const cy = num(p, 'cy', 0.5) * h;
  const maxR = Math.min(w, h) * 0.5;
  ctx.lineWidth = num(p, 'line', 1.5);
  for (let i = 1; i <= n; i++) {
    const r = (i / n) * maxR;
    ctx.strokeStyle = rgba(colors[1] ?? colors[0], 0.15 + 0.5 * (1 - i / n));
    ctx.setLineDash(i % 2 ? [] : [4, 8]);
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
    const a = rng() * Math.PI * 2;
    ctx.fillStyle = i % 3 === 0 ? colors[0] : colors[1] ?? colors[0];
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, ctx.lineWidth * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.setLineDash([]);
};

const wave: PatternFn = (ctx, w, h, colors, rng, p) => {
  const n = num(p, 'count', 12);
  ctx.lineWidth = num(p, 'line', 2);
  for (let i = 0; i < n; i++) {
    const amp = (0.15 + rng() * 0.25) * h;
    const freq = 1 + rng() * 2.5;
    const phase = rng() * Math.PI * 2;
    ctx.strokeStyle = rgba(colors[i % colors.length], 0.15 + (i / n) * 0.7);
    ctx.beginPath();
    for (let x = 0; x <= w; x += 6) {
      const t = x / w;
      const y = h / 2 + Math.sin(t * Math.PI * 2 * freq + phase) * amp * Math.sin(t * Math.PI);
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
};

const dots: PatternFn = (ctx, w, h, colors, _rng, p) => {
  const step = num(p, 'step', 26);
  const r = num(p, 'r', 1.8);
  ctx.fillStyle = colors[0];
  for (let y = step / 2; y < h; y += step)
    for (let x = step / 2; x < w; x += step) {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
};

const stripes: PatternFn = (ctx, w, h, colors, _rng, p) => {
  const gap = num(p, 'gap', 28);
  const lw = num(p, 'line', 10);
  ctx.strokeStyle = colors[0];
  ctx.lineWidth = lw;
  ctx.beginPath();
  for (let x = -h; x < w + h; x += gap) {
    ctx.moveTo(x, h);
    ctx.lineTo(x + h, 0);
  }
  ctx.stroke();
};

const sphere: PatternFn = (ctx, w, h, colors, _rng, p) => {
  const r = Math.min(w, h) / 2 - 2;
  const cx = w / 2;
  const cy = h / 2;
  const tilt = num(p, 'tilt', 0.35);
  ctx.lineWidth = num(p, 'line', 1.4);
  ctx.strokeStyle = rgba(colors[0], 0.85);
  const glow = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, 0, cx, cy, r * 1.1);
  glow.addColorStop(0, rgba(colors[1] ?? colors[0], 0.35));
  glow.addColorStop(1, rgba(colors[1] ?? colors[0], 0));
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  for (let i = 1; i < 8; i++) {
    const lat = -Math.PI / 2 + (i / 8) * Math.PI;
    const ry = Math.sin(lat) * r;
    const rr = Math.cos(lat) * r;
    ctx.beginPath();
    ctx.ellipse(cx, cy + ry, rr, rr * tilt, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI;
    ctx.beginPath();
    ctx.ellipse(cx, cy, Math.abs(Math.cos(a)) * r, r, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
};

const terminal: PatternFn = (ctx, w, h, colors, _rng, p) => {
  const lines = (str(p, 'lines', '$ npm run build|> compiling 128 modules|> done in 1.42s|$ ./deploy --prod|> live ✓')).split('|');
  const fs = num(p, 'size', Math.min(h / (lines.length * 1.9), w / 22));
  ctx.font = `500 ${fs}px ${FONT.mono}`;
  ctx.textBaseline = 'top';
  lines.forEach((l, i) => {
    ctx.fillStyle = l.startsWith('$') ? colors[0] : rgba(colors[1] ?? '#ffffff', 0.7);
    ctx.fillText(l, 0, i * fs * 1.7);
  });
  ctx.fillStyle = colors[0];
  ctx.fillRect(0, lines.length * fs * 1.7, fs * 0.6, fs * 1.1);
};

const bars: PatternFn = (ctx, w, h, colors, rng, p) => {
  const n = num(p, 'count', 12);
  const bw = w / (n * 1.5);
  for (let i = 0; i < n; i++) {
    const t = str(p, 'shape', 'random') === 'rise' ? (i + 1) / n : 0.15 + rng() * 0.85;
    ctx.fillStyle = i === n - 2 ? colors[0] : colors[1] ?? colors[0];
    ctx.fillRect(i * bw * 1.5, h - t * h, bw, t * h);
  }
};

const brackets: PatternFn = (ctx, w, h, colors, _rng, p) => {
  const glyph = str(p, 'glyph', '{ }');
  ctx.fillStyle = colors[0];
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  let s = h;
  ctx.font = `700 ${s}px ${FONT.mono}`;
  const mw = ctx.measureText(glyph).width;
  if (mw > w) s *= w / mw;
  ctx.font = `700 ${s}px ${FONT.mono}`;
  ctx.fillText(glyph, w / 2, h / 2);
};

/** The brand asterisk motif (geometry of the official mark's four bars), used decoratively at large scale. */
const asterisk: PatternFn = (ctx, w, h, colors, _rng, p) => {
  const s = Math.min(w, h) / 36;
  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.rotate((num(p, 'spin', 0) * Math.PI) / 180);
  const outline = bool(p, 'outline', false);
  ctx.lineWidth = num(p, 'line', 2);
  for (const a of [0, 45, 90, 135]) {
    ctx.save();
    ctx.rotate((a * Math.PI) / 180);
    if (outline) {
      ctx.strokeStyle = colors[0];
      ctx.strokeRect(-3 * s, -18 * s, 6 * s, 36 * s);
    } else {
      ctx.fillStyle = colors[0];
      ctx.fillRect(-3 * s, -18 * s, 6 * s, 36 * s);
    }
    ctx.restore();
  }
  ctx.restore();
};

const topo: PatternFn = (ctx, w, h, colors, rng, p) => {
  const n = num(p, 'count', 14);
  ctx.lineWidth = num(p, 'line', 1.4);
  const cx = rng() * w;
  const cy = rng() * h;
  for (let i = 1; i <= n; i++) {
    ctx.strokeStyle = rgba(colors[i % colors.length], 0.2 + (i % 3) * 0.15);
    ctx.beginPath();
    const base = (i / n) * Math.max(w, h) * 0.75;
    for (let a = 0; a <= Math.PI * 2 + 0.01; a += 0.08) {
      const r = base * (1 + 0.12 * Math.sin(a * 3 + i * 0.7) + 0.06 * Math.sin(a * 7 + i));
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r * 0.7;
      if (a === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
};

const blocks: PatternFn = (ctx, w, h, colors, rng, p) => {
  const n = num(p, 'cells', 21);
  const s = Math.min(w, h) / n;
  const finder = (x: number, y: number) => {
    ctx.fillStyle = colors[0];
    ctx.fillRect(x, y, s * 7, s * 7);
    ctx.fillStyle = str(p, 'bg', '#0d0c11');
    ctx.fillRect(x + s, y + s, s * 5, s * 5);
    ctx.fillStyle = colors[0];
    ctx.fillRect(x + s * 2, y + s * 2, s * 3, s * 3);
  };
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const inFinder = (x < 8 && y < 8) || (x >= n - 8 && y < 8) || (x < 8 && y >= n - 8);
      if (inFinder) continue;
      if (rng() < 0.48) {
        ctx.fillStyle = rng() < 0.08 ? colors[1] ?? colors[0] : colors[0];
        ctx.fillRect(x * s, y * s, s, s);
      }
    }
  finder(0, 0);
  finder((n - 7) * s, 0);
  finder(0, (n - 7) * s);
};

const hex: PatternFn = (ctx, w, h, colors, rng, p) => {
  const r = num(p, 'r', 34);
  const dx = r * Math.sqrt(3);
  const dy = r * 1.5;
  ctx.lineWidth = num(p, 'line', 1.5);
  for (let row = -1, y = 0; y < h + r; row++, y = row * dy)
    for (let x = row % 2 ? dx / 2 : 0; x < w + dx; x += dx) {
      ctx.beginPath();
      for (let k = 0; k < 6; k++) {
        const a = (Math.PI / 3) * k + Math.PI / 6;
        const px = x + Math.cos(a) * r * 0.92;
        const py = y + Math.sin(a) * r * 0.92;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      if (rng() < num(p, 'fill', 0.06)) {
        ctx.fillStyle = rgba(colors[1] ?? colors[0], 0.6);
        ctx.fill();
      }
      ctx.strokeStyle = colors[0];
      ctx.stroke();
    }
};

const qubits: PatternFn = (ctx, w, h, colors, rng, p) => {
  // Bloch-sphere style orbitals for quantum themes
  const n = num(p, 'count', 3);
  const cx = w / 2;
  const cy = h / 2;
  const R = Math.min(w, h) * 0.45;
  ctx.lineWidth = num(p, 'line', 2);
  for (let i = 0; i < n; i++) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((i / n) * Math.PI + rng() * 0.2);
    ctx.strokeStyle = rgba(colors[i % colors.length], 0.85);
    ctx.shadowColor = colors[i % colors.length];
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.ellipse(0, 0, R, R * 0.32, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = colors[i % colors.length];
    ctx.beginPath();
    ctx.arc(R * Math.cos(i * 2.1), R * 0.32 * Math.sin(i * 2.1), R * 0.045, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  const core = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 0.25);
  core.addColorStop(0, '#ffffff');
  core.addColorStop(0.35, colors[0]);
  core.addColorStop(1, rgba(colors[0], 0));
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(cx, cy, R * 0.25, 0, Math.PI * 2);
  ctx.fill();
};

const vignette: PatternFn = (ctx, w, h, colors, _rng, p) => {
  const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * num(p, 'inner', 0.3), w / 2, h / 2, Math.hypot(w, h) / 2);
  g.addColorStop(0, rgba(colors[0] ?? '#000000', 0));
  g.addColorStop(1, rgba(colors[0] ?? '#000000', num(p, 'strength', 0.75)));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
};

const scanlines: PatternFn = (ctx, w, h, colors, _rng, p) => {
  const gap = num(p, 'gap', 4);
  ctx.fillStyle = rgba(colors[0] ?? '#000000', num(p, 'alpha', 0.18));
  for (let y = 0; y < h; y += gap) ctx.fillRect(0, y, w, gap / 2);
};

const ticker: PatternFn = (ctx, w, h, colors, _rng, p) => {
  const text = str(p, 'text', 'BREAKING  •  TECHNOLOGY  •  DEVFOUNDY  •  ');
  ctx.fillStyle = colors[1] ?? '#0d0c11';
  ctx.fillRect(0, 0, w, h);
  ctx.font = `700 ${h * 0.5}px ${FONT.condensed}`;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = colors[0];
  const tw = ctx.measureText(text).width || 1;
  for (let x = -num(p, 'offset', 0.3) * tw; x < w; x += tw) ctx.fillText(text, x, h / 2 + h * 0.03);
};

const bracketsFrame: PatternFn = (ctx, w, h, colors, _rng, p) => {
  const len = Math.min(w, h) * num(p, 'len', 0.12);
  ctx.strokeStyle = colors[0];
  ctx.lineWidth = num(p, 'line', 4);
  ctx.lineCap = 'square';
  const corners: [number, number, number, number][] = [
    [0, 0, 1, 1],
    [w, 0, -1, 1],
    [0, h, 1, -1],
    [w, h, -1, -1],
  ];
  for (const [x, y, sx, sy] of corners) {
    ctx.beginPath();
    ctx.moveTo(x, y + sy * len);
    ctx.lineTo(x, y);
    ctx.lineTo(x + sx * len, y);
    ctx.stroke();
  }
};

export const PATTERNS: Record<string, PatternFn> = {
  grid: withMask(grid),
  perspectiveGrid: withMask(perspectiveGrid),
  circuit: withMask(circuit),
  binary: withMask(binary),
  geometry: withMask(geometry),
  mesh,
  code,
  window: window_,
  particles: withMask(particles),
  streaks,
  diagram: withMask(diagram),
  glass,
  iso,
  halftone: withMask(halftone),
  spotlight,
  neural: withMask(neural),
  noise,
  rings: withMask(rings),
  wave: withMask(wave),
  dots: withMask(dots),
  stripes: withMask(stripes),
  sphere,
  terminal,
  bars: withMask(bars),
  brackets,
  asterisk,
  topo: withMask(topo),
  blocks,
  hex: withMask(hex),
  qubits,
  vignette,
  scanlines,
  ticker,
  frame: bracketsFrame,
};

export const PATTERN_LIBRARY: { kind: string; label: string; colors: string[]; params?: Params; aspect?: number }[] = [
  { kind: 'grid', label: 'Glowing grid', colors: ['#8e92ff55', '#fb633e'], params: { glow: true, cell: 48, fade: 'radial', nodes: true } },
  { kind: 'perspectiveGrid', label: 'Horizon grid', colors: ['#8e92ff', '#0d0c11'], params: { horizon: 0.3 } },
  { kind: 'circuit', label: 'Circuit traces', colors: ['#8e92ff', '#fb633e'], params: { fade: 'radial' } },
  { kind: 'binary', label: 'Binary rain', colors: ['#c0bbff', '#fb633e'], params: { fade: 'bottom' } },
  { kind: 'geometry', label: 'Abstract geometry', colors: ['#fb633e', '#c0bbff', '#ffb482'] },
  { kind: 'mesh', label: 'Gradient mesh', colors: ['#3339a9', '#fb633e', '#8e92ff'] },
  { kind: 'code', label: 'Code snippet', colors: ['#fb633e', '#c7db7b', '#e7e3f2'], aspect: 1.5 },
  { kind: 'window', label: 'Interface panel', colors: ['#fb633e', '#c0bbff'], aspect: 1.4 },
  { kind: 'particles', label: 'Particles', colors: ['#ffffff', '#c0bbff', '#fb633e'] },
  { kind: 'streaks', label: 'Light streaks', colors: ['#fb633e', '#8e92ff'] },
  { kind: 'diagram', label: 'Technical diagram', colors: ['#fb633e', '#c0bbff'], aspect: 1.6 },
  { kind: 'glass', label: 'Glass panel', colors: ['#ffffff'], aspect: 1.3 },
  { kind: 'iso', label: '3D bars', colors: ['#fb633e', '#9b97d6'], aspect: 1.4 },
  { kind: 'halftone', label: 'Halftone', colors: ['#fb633e'], params: { dir: 'radial' } },
  { kind: 'spotlight', label: 'Spotlight', colors: ['#ffffff', '#8e92ff'] },
  { kind: 'neural', label: 'Neural network', colors: ['#fb633e', '#c0bbff'], aspect: 1.4 },
  { kind: 'sphere', label: 'Wireframe sphere', colors: ['#c0bbff', '#3339a9'], aspect: 1 },
  { kind: 'rings', label: 'Orbit rings', colors: ['#fb633e', '#c0bbff'], aspect: 1 },
  { kind: 'wave', label: 'Waveform', colors: ['#c0bbff', '#fb633e'] },
  { kind: 'asterisk', label: 'Brand asterisk', colors: ['#fb633e'], aspect: 1 },
  { kind: 'hex', label: 'Hex grid', colors: ['#8e92ff44', '#fb633e'], params: { fade: 'radial' } },
  { kind: 'topo', label: 'Contours', colors: ['#c0bbff', '#8e92ff'] },
  { kind: 'blocks', label: 'Matrix blocks', colors: ['#f7f2e4', '#fb633e'], aspect: 1 },
  { kind: 'terminal', label: 'Terminal lines', colors: ['#fb633e', '#f7f2e4'], aspect: 2 },
  { kind: 'qubits', label: 'Quantum orbitals', colors: ['#c0bbff', '#fb633e', '#8e92ff'], aspect: 1 },
  { kind: 'dots', label: 'Dot matrix', colors: ['#ffffff33'] },
  { kind: 'stripes', label: 'Stripes', colors: ['#fb633e22'] },
  { kind: 'frame', label: 'Corner brackets', colors: ['#fb633e'] },
];

export function drawPattern(ctx: CanvasRenderingContext2D, kind: string, w: number, h: number, colors: string[], seed: number, params: Params = {}) {
  const fn = PATTERNS[kind];
  if (!fn) return;
  ctx.save();
  fn(ctx, w, h, colors.length ? colors : ['#ffffff'], mulberry32(seed), params);
  ctx.restore();
}
