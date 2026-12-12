import type { Format, FormatId, LayoutClass } from './types';

/** Deterministic PRNG (mulberry32, as used in the DevFoundy content-formula engine). */
export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export type Rng = () => number;

export function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const pick = <T,>(rng: Rng, arr: readonly T[]): T => arr[Math.floor(rng() * arr.length) % arr.length];
export const range = (rng: Rng, a: number, b: number) => a + (b - a) * rng();

let idCounter = 0;
export function uid(prefix = 'id'): string {
  idCounter = (idCounter + 1) % 1e6;
  const rnd = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now().toString(36)}${idCounter.toString(36)}${rnd}`;
}

// ---------- colour ----------
export function parseHex(hex: string): [number, number, number, number] {
  let h = hex.trim().replace('#', '');
  if (h.length === 3 || h.length === 4) h = h.split('').map((c) => c + c).join('');
  const n = parseInt(h.slice(0, 6), 16);
  const a = h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1;
  if (Number.isNaN(n)) return [0, 0, 0, 1];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255, a];
}
export function toHex(r: number, g: number, b: number): string {
  const c = (v: number) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0');
  return `#${c(r)}${c(g)}${c(b)}`;
}
export function rgba(hex: string, alpha: number): string {
  const [r, g, b] = parseHex(hex);
  return `rgba(${r},${g},${b},${alpha})`;
}
export function mix(a: string, b: string, t: number): string {
  const A = parseHex(a);
  const B = parseHex(b);
  return toHex(lerp(A[0], B[0], t), lerp(A[1], B[1], t), lerp(A[2], B[2], t));
}
export function relLuminance(r: number, g: number, b: number): number {
  const f = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}
export function luminance(hex: string): number {
  const [r, g, b] = parseHex(hex);
  return relLuminance(r, g, b);
}
export function contrastRatio(l1: number, l2: number): number {
  const [a, b] = l1 > l2 ? [l1, l2] : [l2, l1];
  return (a + 0.05) / (b + 0.05);
}
export function contrast(a: string, b: string): number {
  return contrastRatio(luminance(a), luminance(b));
}
export const isDark = (hex: string) => luminance(hex) < 0.2;

// ---------- formats ----------
export const FORMATS: Format[] = [
  { id: 'yt', label: 'YouTube thumbnail', w: 1280, h: 720 },
  { id: 'yt-hd', label: 'YouTube HD', w: 1920, h: 1080 },
  { id: 'ig-square', label: 'Instagram square', w: 1080, h: 1080 },
  { id: 'ig-portrait', label: 'Instagram portrait', w: 1080, h: 1350 },
  { id: 'story', label: 'Shorts / Reels cover', w: 1080, h: 1920 },
];
export function formatById(id: FormatId): Format {
  return FORMATS.find((f) => f.id === id) ?? FORMATS[0];
}
export function customFormat(w: number, h: number): Format {
  return { id: 'custom', label: 'Custom', w: clamp(Math.round(w), 320, 4096), h: clamp(Math.round(h), 320, 4096) };
}
export function layoutClass(w: number, h: number): LayoutClass {
  const r = w / h;
  if (r >= 1.3) return 'landscape';
  if (r >= 0.9) return 'square';
  if (r >= 0.7) return 'portrait';
  return 'tall';
}

/** Safe margins. 9:16 covers keep clear of Shorts/Reels chrome (content-formula SAFE: top ~14%, bottom ~22%, right ~11%). */
export function safeArea(w: number, h: number) {
  const lc = layoutClass(w, h);
  const m = Math.round(Math.min(w, h) * 0.065);
  if (lc === 'tall') {
    return { left: Math.round(w * 0.089), right: Math.round(w * 0.111), top: Math.round(h * 0.14), bottom: Math.round(h * 0.22), m };
  }
  return { left: m, right: m, top: m, bottom: m, m };
}

export function slugify(s: string): string {
  return s
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80) || 'untitled';
}

export function exportFilename(title: string, w: number, h: number, ext: string, suffix = ''): string {
  return `devfoundy-${slugify(title)}${suffix ? '-' + suffix : ''}-${w}x${h}.${ext}`;
}

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / 1024 / 1024).toFixed(2)} MB`;
}

export function debounce<A extends unknown[]>(fn: (...a: A) => void, ms: number) {
  let t: ReturnType<typeof setTimeout> | undefined;
  const d = (...a: A) => {
    if (t) clearTimeout(t);
    t = setTimeout(() => fn(...a), ms);
  };
  d.cancel = () => t && clearTimeout(t);
  return d;
}

export const yieldToMain = () => new Promise<void>((r) => setTimeout(r, 0));
