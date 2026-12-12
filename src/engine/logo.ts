/** Protected branding layer: placement, contrast resolution and mutation guards. */
import { C, LOGO } from '../brand/tokens';
import type { Layer, LogoLayer, LogoPosition, LogoVariant, Scene } from '../core/types';
import { clamp, contrast, contrastRatio, relLuminance, toHex } from '../core/util';
import { logoMetrics } from '../render/draw';
import type { Box } from './title';

export const LOGO_ID = 'df-logo';
export const LOGO_POSITIONS: LogoPosition[] = ['top-left', 'top-right', 'bottom-left', 'bottom-right'];
export const DEFAULT_LOGO_SIZE = 0.068;

export function logoMargin(w: number, h: number) {
  return Math.round(Math.min(w, h) * 0.055);
}

export function makeLogoLayer(
  w: number,
  h: number,
  position: LogoPosition,
  variant: LogoVariant,
  sizeRatio = DEFAULT_LOGO_SIZE,
  tone: 'dark' | 'light' = 'dark',
  plate = false,
): LogoLayer {
  const ratio = clamp(sizeRatio, LOGO.minSizeRatio, LOGO.maxSizeRatio);
  const mark = Math.round(Math.min(w, h) * ratio);
  const m = logoMetrics(variant, mark, plate);
  const margin = logoMargin(w, h);
  // 9:16 covers keep the logo out of the Shorts/Reels chrome bands
  const tall = w / h < 0.7;
  const top = tall ? Math.round(h * 0.075) : margin;
  const bottom = tall ? Math.round(h * 0.2) : margin;
  const lw = Math.min(m.w, w - margin * 2);
  const lh = (m.h * lw) / m.w;
  const x = position.endsWith('left') ? margin : w - margin - lw;
  const y = position.startsWith('top') ? top : h - bottom - lh;
  return {
    id: LOGO_ID,
    name: 'DevFoundy logo (protected)',
    type: 'logo',
    protected: true,
    variant,
    position,
    x,
    y,
    w: lw,
    h: lh,
    rotation: 0,
    opacity: 1,
    visible: true,
    locked: true,
    origin: 'template',
    role: 'brand',
    textColor: tone === 'dark' ? C.cream : C.ink,
    plate,
    sizeRatio: ratio,
  };
}

/** The logo box plus clear space; templates keep text out of it. */
export function logoClearBox(l: { x: number; y: number; w: number; h: number }, w: number, h: number): Box {
  const pad = Math.round(Math.min(w, h) * 0.03);
  return { x: l.x - pad, y: l.y - pad, w: l.w + pad * 2, h: l.h + pad * 2 };
}

/** Trim a text box so it no longer overlaps the logo clear box. Chooses the cut that keeps the most area. */
export function avoidBox(b: Box, logo: Box): Box {
  const overlapX = b.x < logo.x + logo.w && b.x + b.w > logo.x;
  const overlapY = b.y < logo.y + logo.h && b.y + b.h > logo.y;
  if (!overlapX || !overlapY) return b;
  const options: Box[] = [
    { x: b.x, y: logo.y + logo.h, w: b.w, h: b.y + b.h - (logo.y + logo.h) }, // below logo
    { x: b.x, y: b.y, w: b.w, h: logo.y - b.y }, // above logo
    { x: b.x, y: b.y, w: logo.x - b.x, h: b.h }, // left of logo
    { x: logo.x + logo.w, y: b.y, w: b.x + b.w - (logo.x + logo.w), h: b.h }, // right of logo
  ].filter((o) => o.w > 0 && o.h > 0);
  if (!options.length) return b;
  return options.reduce((best, o) => (o.w * o.h > best.w * best.h ? o : best));
}

// ---------------------------------------------------------------- contrast

export interface LogoSample {
  avg: string;
  lum: number;
  lumStd: number;
}

const sampleCache = new Map<string, LogoSample>();

/** Average colour and luminance variance of the scene underneath the logo (logo excluded). */
export function sampleUnderLogo(scene: Scene, logo: LogoLayer, draw: (ctx: CanvasRenderingContext2D, s: Scene) => void): LogoSample | null {
  if (typeof document === 'undefined') return null;
  const key = JSON.stringify([scene.w, scene.h, logo.x, logo.y, logo.w, logo.h, scene.layers.filter((l) => l.type !== 'logo')]);
  const hit = sampleCache.get(key);
  if (hit) return hit;
  const scale = Math.min(1, 96 / Math.max(logo.w, 1));
  const c = document.createElement('canvas');
  c.width = Math.max(4, Math.round(logo.w * scale));
  c.height = Math.max(4, Math.round(logo.h * scale));
  const ctx = c.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;
  ctx.scale(scale, scale);
  ctx.translate(-logo.x, -logo.y);
  draw(ctx, { ...scene, layers: scene.layers.filter((l) => l.type !== 'logo') });
  const data = ctx.getImageData(0, 0, c.width, c.height).data;
  let r = 0, g = 0, b = 0, n = 0;
  const lums: number[] = [];
  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3] / 255;
    // transparent areas are rendered over black in exports
    const R = data[i] * a, G = data[i + 1] * a, B = data[i + 2] * a;
    r += R; g += G; b += B; n++;
    lums.push(relLuminance(R, G, B));
  }
  const lum = lums.reduce((x, y) => x + y, 0) / Math.max(1, n);
  const lumStd = Math.sqrt(lums.reduce((x, y) => x + (y - lum) ** 2, 0) / Math.max(1, n));
  const out = { avg: toHex(r / n, g / n, b / n), lum, lumStd };
  if (sampleCache.size > 300) sampleCache.clear();
  sampleCache.set(key, out);
  return out;
}

export interface ContrastDecision {
  textColor: string;
  plate: boolean;
  tileContrast: number;
  textContrast: number;
}

/** Decide wordmark colour and whether a backing plate is needed. The orange tile is never recoloured. */
export function decideContrast(sample: LogoSample, variant: LogoVariant): ContrastDecision {
  const cream = contrastRatio(relLuminanceHex(C.cream), sample.lum);
  const ink = contrastRatio(relLuminanceHex(C.ink), sample.lum);
  const textColor = cream >= ink ? C.cream : C.ink;
  const textContrast = Math.max(cream, ink);
  const tileContrast = contrast(C.orange, sample.avg);
  const busy = sample.lumStd > 0.16;
  const plate = tileContrast < 1.7 || busy || (variant !== 'mark' && textContrast < 3.5);
  return { textColor, plate, tileContrast, textContrast };
}

function relLuminanceHex(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  return relLuminance((n >> 16) & 255, (n >> 8) & 255, n & 255);
}

// ---------------------------------------------------------------- guards

export type GuardResult<T> = { ok: true; value: T } | { ok: false; reason: string };

/** Fields a user may change on the logo. Everything else is rejected. */
const LOGO_EDITABLE = new Set(['position', 'variant', 'sizeRatio']);

export function guardLogoPatch(patch: Record<string, unknown>): GuardResult<Record<string, unknown>> {
  if ('deleted' in patch && patch.deleted) return { ok: false, reason: 'The DevFoundy logo is protected and cannot be deleted.' };
  if ('visible' in patch && patch.visible === false) return { ok: false, reason: 'The DevFoundy logo is protected and cannot be hidden.' };
  if ('opacity' in patch && Number(patch.opacity) < 1) return { ok: false, reason: 'The DevFoundy logo must stay fully opaque.' };
  const bad = Object.keys(patch).filter((k) => !LOGO_EDITABLE.has(k) && !['x', 'y', 'w', 'h'].includes(k));
  if (bad.length) return { ok: false, reason: `The logo is protected: ${bad.join(', ')} cannot be changed. Use the approved positions instead.` };
  return { ok: true, value: patch };
}

/** Snap an arbitrary drag position to the nearest approved corner. */
export function nearestCorner(x: number, y: number, lw: number, lh: number, w: number, h: number): LogoPosition {
  const cx = x + lw / 2;
  const cy = y + lh / 2;
  return `${cy < h / 2 ? 'top' : 'bottom'}-${cx < w / 2 ? 'left' : 'right'}` as LogoPosition;
}

/** Enforce: exactly one logo, visible, opaque, in bounds, on top. Returns a corrected layer list. */
export function enforceLogo(layers: Layer[], w: number, h: number): Layer[] {
  const logos = layers.filter((l): l is LogoLayer => l.type === 'logo');
  const rest = layers.filter((l) => l.type !== 'logo');
  if (!logos.length) return layers;
  const logo = { ...logos[0] };
  logo.visible = true;
  logo.opacity = 1;
  logo.rotation = 0;
  logo.blur = 0;
  logo.blend = undefined;
  logo.locked = true;
  logo.w = Math.min(logo.w, w);
  logo.h = Math.min(logo.h, h);
  logo.x = clamp(logo.x, 0, w - logo.w);
  logo.y = clamp(logo.y, 0, h - logo.h);
  return [...rest, logo];
}
