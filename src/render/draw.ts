/**
 * The one renderer. Editor (via Konva custom shapes), gallery previews, variations, batch and export all call
 * drawLayer/drawScene, so what you see in the editor is exactly what gets exported.
 */
import { C, FONT } from '../brand/tokens';
import type { ImageLayer, Layer, LogoLayer, Paint, Scene, TextLayer } from '../core/types';
import { layoutText, resolveFamily, type FontSpec, type TextLayout } from '../engine/title';
import { getImage, logoSrc } from './assets';
import { canvasMeasure } from './measure';
import { drawPattern } from './patterns';

export function makePaint(ctx: CanvasRenderingContext2D, paint: Paint, w: number, h: number): string | CanvasGradient {
  if (typeof paint === 'string') return paint;
  if (paint.type === 'linear') {
    const a = ((paint.angle - 90) * Math.PI) / 180;
    const len = Math.abs(w * Math.cos(a)) + Math.abs(h * Math.sin(a));
    const cx = w / 2;
    const cy = h / 2;
    const dx = (Math.cos(a) * len) / 2;
    const dy = (Math.sin(a) * len) / 2;
    const g = ctx.createLinearGradient(cx - dx, cy - dy, cx + dx, cy + dy);
    paint.stops.forEach(([o, c]) => g.addColorStop(Math.min(1, Math.max(0, o)), c));
    return g;
  }
  const r = paint.r * Math.max(w, h);
  const g = ctx.createRadialGradient(paint.cx * w, paint.cy * h, 0, paint.cx * w, paint.cy * h, r);
  paint.stops.forEach(([o, c]) => g.addColorStop(Math.min(1, Math.max(0, o)), c));
  return g;
}

/** First solid colour of a paint, used for contrast checks. */
export function paintColor(p: Paint): string {
  return typeof p === 'string' ? p : p.stops[0]?.[1] ?? '#000000';
}

export interface DrawOptions {
  /** Skip the protected logo (used for contrast sampling). */
  skipLogo?: boolean;
  /** Ids to skip (editor draws the selection's text editor overlay). */
  skip?: Set<string>;
}

export function drawScene(ctx: CanvasRenderingContext2D, scene: Scene, opts: DrawOptions = {}) {
  for (const layer of scene.layers) {
    if (!layer.visible) continue;
    if (opts.skipLogo && layer.type === 'logo') continue;
    if (opts.skip?.has(layer.id)) continue;
    ctx.save();
    ctx.translate(layer.x + layer.w / 2, layer.y + layer.h / 2);
    if (layer.rotation) ctx.rotate((layer.rotation * Math.PI) / 180);
    ctx.translate(-layer.w / 2, -layer.h / 2);
    drawLayer(ctx, layer, scene);
    ctx.restore();
  }
}

/** Draw a layer in its local box (0,0)-(w,h). Applies opacity, blend, blur and shadow. */
export function drawLayer(ctx: CanvasRenderingContext2D, layer: Layer, scene?: Scene) {
  ctx.save();
  ctx.globalAlpha *= layer.type === 'logo' ? 1 : layer.opacity;
  if (layer.blend) ctx.globalCompositeOperation = layer.blend;
  if (layer.blur) ctx.filter = `blur(${layer.blur}px)`;
  if (layer.shadow && layer.type !== 'text') {
    ctx.shadowColor = layer.shadow.color;
    ctx.shadowBlur = layer.shadow.blur;
    ctx.shadowOffsetX = layer.shadow.x;
    ctx.shadowOffsetY = layer.shadow.y;
  }
  switch (layer.type) {
    case 'rect': {
      ctx.fillStyle = makePaint(ctx, layer.fill, layer.w, layer.h);
      ctx.beginPath();
      if (layer.radius) ctx.roundRect(0, 0, layer.w, layer.h, Math.min(layer.radius, layer.w / 2, layer.h / 2));
      else ctx.rect(0, 0, layer.w, layer.h);
      ctx.fill();
      if (layer.stroke) {
        ctx.shadowColor = 'transparent';
        ctx.strokeStyle = layer.stroke.color;
        ctx.lineWidth = layer.stroke.width;
        ctx.setLineDash(layer.stroke.dash ?? []);
        ctx.stroke();
      }
      break;
    }
    case 'ellipse': {
      ctx.fillStyle = makePaint(ctx, layer.fill, layer.w, layer.h);
      ctx.beginPath();
      ctx.ellipse(layer.w / 2, layer.h / 2, layer.w / 2, layer.h / 2, 0, 0, Math.PI * 2);
      ctx.fill();
      if (layer.stroke) {
        ctx.shadowColor = 'transparent';
        ctx.strokeStyle = layer.stroke.color;
        ctx.lineWidth = layer.stroke.width;
        ctx.setLineDash(layer.stroke.dash ?? []);
        ctx.stroke();
      }
      break;
    }
    case 'poly': {
      const pts = layer.points;
      ctx.beginPath();
      for (let i = 0; i < pts.length; i += 2) {
        const x = pts[i] * layer.w;
        const y = pts[i + 1] * layer.h;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      if (layer.closed) ctx.closePath();
      if (layer.fill) {
        ctx.fillStyle = makePaint(ctx, layer.fill, layer.w, layer.h);
        ctx.fill();
      }
      if (layer.stroke) {
        ctx.strokeStyle = layer.stroke.color;
        ctx.lineWidth = layer.stroke.width;
        ctx.lineCap = layer.stroke.cap ?? 'round';
        ctx.lineJoin = 'round';
        ctx.setLineDash(layer.stroke.dash ?? []);
        ctx.stroke();
      }
      break;
    }
    case 'text':
      drawText(ctx, layer);
      break;
    case 'image':
      drawImageLayer(ctx, layer);
      break;
    case 'pattern':
      ctx.beginPath();
      ctx.rect(0, 0, layer.w, layer.h);
      ctx.clip();
      drawPattern(ctx, layer.kind, layer.w, layer.h, layer.colors, layer.seed, layer.params);
      break;
    case 'logo':
      drawLogo(ctx, layer, scene);
      break;
  }
  ctx.restore();
}

// ---------------------------------------------------------------- text

export function textLayout(layer: TextLayer): TextLayout {
  const font: FontSpec = { family: layer.font, weight: layer.weight, italic: layer.italic };
  const e = layer.emphasis;
  const emphasisFont: FontSpec | undefined = e
    ? { family: e.font ?? layer.font, weight: e.weight ?? layer.weight, italic: e.italic ?? (e.mode === 'serif' ? true : layer.italic) }
    : undefined;
  const pad = e?.mode === 'box' ? 0.92 : 1;
  return layoutText(
    {
      text: layer.text,
      width: Math.max(10, layer.w * pad),
      height: Math.max(10, layer.h),
      font,
      emphasisFont: e?.mode === 'serif' ? { ...emphasisFont!, family: e.font ?? 'serif', weight: e.weight ?? 500 } : emphasisFont,
      emphasis: e?.words ?? [],
      emphasisScale: e?.scale ?? 1,
      isolateEmphasis: layer.isolateEmphasis,
      maxSize: layer.maxSize,
      minSize: layer.minSize,
      lineHeight: layer.lineHeight,
      tracking: layer.tracking,
      uppercase: layer.uppercase,
      maxLines: layer.maxLines,
      balance: layer.balance,
    },
    canvasMeasure,
  );
}

function setTracking(ctx: CanvasRenderingContext2D, px: number): boolean {
  const c = ctx as CanvasRenderingContext2D & { letterSpacing?: string };
  if ('letterSpacing' in c) {
    c.letterSpacing = `${px}px`;
    return true;
  }
  return px === 0;
}

function fillTracked(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, track: number, stroke = false) {
  if (setTracking(ctx, track)) {
    if (stroke) ctx.strokeText(text, x, y);
    else ctx.fillText(text, x, y);
    setTracking(ctx, 0);
    return;
  }
  let cx = x;
  for (const ch of text) {
    if (stroke) ctx.strokeText(ch, cx, y);
    else ctx.fillText(ch, cx, y);
    cx += ctx.measureText(ch).width + track;
  }
}

export function drawText(ctx: CanvasRenderingContext2D, layer: TextLayer) {
  const lay = textLayout(layer);
  const e = layer.emphasis;
  let y = layer.valign === 'top' ? 0 : layer.valign === 'bottom' ? layer.h - lay.height : (layer.h - lay.height) / 2;
  const baseColor = makePaint(ctx, layer.color, layer.w, layer.h);
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  for (const line of lay.lines) {
    const x0 = layer.align === 'left' ? 0 : layer.align === 'right' ? layer.w - line.width : (layer.w - line.width) / 2;
    const baseline = y + line.height / 2 + line.size * 0.35;
    for (const wd of line.words) {
      const emph = wd.emph && e;
      const spec: FontSpec = emph
        ? {
            family: e.mode === 'serif' ? e.font ?? 'serif' : e.font ?? layer.font,
            weight: e.weight ?? (e.mode === 'serif' ? 500 : layer.weight),
            italic: e.italic ?? (e.mode === 'serif' ? true : layer.italic),
          }
        : { family: layer.font, weight: layer.weight, italic: layer.italic };
      ctx.font = `${spec.italic ? 'italic ' : ''}${spec.weight} ${wd.size}px ${resolveFamily(spec.family)}`;
      const x = x0 + wd.x;
      const track = layer.tracking * wd.size;
      if (emph && e.mode === 'box') {
        const padX = wd.size * 0.12;
        ctx.save();
        ctx.fillStyle = e.color;
        ctx.fillRect(x - padX, baseline - wd.size * 0.82, wd.width + padX * 2, wd.size * 1.02);
        ctx.restore();
      }
      if (layer.shadow) {
        ctx.shadowColor = layer.shadow.color;
        ctx.shadowBlur = layer.shadow.blur;
        ctx.shadowOffsetX = layer.shadow.x;
        ctx.shadowOffsetY = layer.shadow.y;
      }
      if (emph && e.mode === 'outline') {
        ctx.strokeStyle = e.color;
        ctx.lineWidth = Math.max(1.5, wd.size * 0.035);
        ctx.lineJoin = 'round';
        fillTracked(ctx, wd.text, x, baseline, track, true);
      } else {
        ctx.fillStyle = emph ? (e.mode === 'box' ? e.boxText ?? C.night : e.color) : baseColor;
        fillTracked(ctx, wd.text, x, baseline, track);
        if (layer.stroke && !emph) {
          ctx.shadowColor = 'transparent';
          ctx.strokeStyle = layer.stroke.color;
          ctx.lineWidth = layer.stroke.width;
          fillTracked(ctx, wd.text, x, baseline, track, true);
        }
      }
      ctx.shadowColor = 'transparent';
      if (emph && e.mode === 'underline') {
        ctx.fillStyle = e.color;
        ctx.fillRect(x, baseline + wd.size * 0.1, wd.width, Math.max(3, wd.size * 0.08));
      }
    }
    y += line.height;
  }
}

// ---------------------------------------------------------------- images

function drawImageLayer(ctx: CanvasRenderingContext2D, layer: ImageLayer) {
  const img = getImage(layer.src);
  ctx.beginPath();
  if (layer.radius) ctx.roundRect(0, 0, layer.w, layer.h, layer.radius);
  else ctx.rect(0, 0, layer.w, layer.h);
  if (!img) {
    ctx.fillStyle = 'rgba(128,128,128,0.15)';
    ctx.fill();
    return;
  }
  ctx.save();
  ctx.clip();
  if (layer.grayscale) ctx.filter = `${ctx.filter !== 'none' ? ctx.filter : ''} grayscale(1)`.trim();
  const iw = img.naturalWidth;
  const ih = img.naturalHeight;
  let dw = layer.w;
  let dh = layer.h;
  if (layer.fit !== 'fill') {
    const s = layer.fit === 'cover' ? Math.max(layer.w / iw, layer.h / ih) : Math.min(layer.w / iw, layer.h / ih);
    dw = iw * s;
    dh = ih * s;
  }
  ctx.drawImage(img, (layer.w - dw) / 2, (layer.h - dh) / 2, dw, dh);
  ctx.filter = 'none';
  if (layer.tint) {
    ctx.globalAlpha = layer.tint.alpha;
    ctx.fillStyle = layer.tint.color;
    ctx.fillRect(0, 0, layer.w, layer.h);
  }
  ctx.restore();
}

// ---------------------------------------------------------------- logo

export interface LogoMetrics {
  w: number;
  h: number;
  pad: number;
  mark: number;
  wordSize: number;
  wordX: number;
  tagW: number;
}

/** Lockup geometry for a given mark size. */
export function logoMetrics(variant: LogoLayer['variant'], mark: number, plate: boolean): LogoMetrics {
  const pad = plate ? mark * 0.32 : 0;
  if (variant === 'mark') return { w: mark + pad * 2, h: mark + pad * 2, pad, mark, wordSize: 0, wordX: 0, tagW: 0 };
  const wordSize = mark * 0.62;
  const wordX = mark * 1.28;
  const wordW = canvasMeasureSafe('DevFoundy.', `800 ${wordSize}px ${FONT.sans}`) - wordSize * 0.05 * 9;
  const tagW = variant === 'academy' ? canvasMeasureSafe('ACADEMY', `600 ${mark * 0.3}px ${FONT.mono}`) + mark * 0.3 * 0.22 * 7 + mark * 0.5 : 0;
  const w = wordX + wordW + (tagW ? mark * 0.35 + tagW : 0);
  return { w: w + pad * 2, h: mark + pad * 2, pad, mark, wordSize, wordX, tagW };
}

function canvasMeasureSafe(text: string, font: string) {
  try {
    return canvasMeasure(text, font);
  } catch {
    return text.length * parseFloat(font.split('px')[0].split(' ').pop() ?? '20') * 0.6;
  }
}

function drawLogo(ctx: CanvasRenderingContext2D, layer: LogoLayer, _scene?: Scene) {
  // Logo ignores opacity/blur/blend by contract.
  ctx.globalAlpha = 1;
  ctx.filter = 'none';
  ctx.globalCompositeOperation = 'source-over';
  ctx.shadowColor = 'transparent';
  const m = logoMetrics(layer.variant, layer.h / (layer.plate ? 1.64 : 1), layer.plate);
  // Scale the lockup uniformly into the layer box (keeps aspect ratio under any resize).
  const s = Math.min(layer.w / m.w, layer.h / m.h);
  ctx.save();
  ctx.translate((layer.w - m.w * s) / 2, (layer.h - m.h * s) / 2);
  ctx.scale(s, s);
  if (layer.plate) {
    ctx.fillStyle = 'rgba(13,12,17,0.88)';
    ctx.beginPath();
    ctx.roundRect(0, 0, m.w, m.h, m.mark * 0.22);
    ctx.fill();
  }
  const img = getImage(logoSrc());
  if (img) ctx.drawImage(img, m.pad, m.pad, m.mark, m.mark);
  if (layer.variant !== 'mark') {
    const color = layer.plate ? C.cream : layer.textColor;
    ctx.font = `800 ${m.wordSize}px ${FONT.sans}`;
    ctx.textBaseline = 'middle';
    const y = m.pad + m.mark / 2 + m.wordSize * 0.04;
    const track = -0.05 * m.wordSize;
    ctx.fillStyle = color;
    fillTracked(ctx, 'DevFoundy', m.pad + m.wordX, y, track);
    const dw = canvasMeasureSafe('DevFoundy', ctx.font) + track * 9;
    ctx.fillStyle = C.orange;
    fillTracked(ctx, '.', m.pad + m.wordX + dw, y, track);
    if (layer.variant === 'academy') {
      const x = m.pad + m.w - m.pad * 2 - m.tagW;
      const th = m.mark * 0.62;
      ctx.strokeStyle = color;
      ctx.globalAlpha = 0.7;
      ctx.lineWidth = Math.max(1, m.mark * 0.035);
      ctx.strokeRect(x, m.pad + (m.mark - th) / 2, m.tagW, th);
      ctx.globalAlpha = 1;
      ctx.font = `600 ${m.mark * 0.3}px ${FONT.mono}`;
      ctx.fillStyle = color;
      fillTracked(ctx, 'ACADEMY', x + m.mark * 0.25, y, m.mark * 0.3 * 0.22);
    }
  }
  ctx.restore();
}

/** Render a scene into a fresh canvas at a given scale. */
export function renderToCanvas(scene: Scene, scale = 1, opts: DrawOptions = {}): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(scene.w * scale));
  c.height = Math.max(1, Math.round(scene.h * scale));
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');
  ctx.scale(scale, scale);
  drawScene(ctx, scene, opts);
  return c;
}
