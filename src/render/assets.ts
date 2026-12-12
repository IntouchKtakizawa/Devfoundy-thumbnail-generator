/** Image cache + font readiness. Rendering never fetches remote images: only bundled files and user uploads (data URLs). */
import { FONT } from '../brand/tokens';
import { LOGO } from '../brand/tokens';

type Entry = { img: HTMLImageElement; status: 'loading' | 'ok' | 'error'; promise: Promise<HTMLImageElement>; failedAt?: number };
const images = new Map<string, Entry>();
const listeners = new Set<() => void>();

export function onAssetsChange(fn: () => void) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
const notify = () => listeners.forEach((f) => f());

/** Override for tests: lets Playwright simulate a missing logo file. */
export function logoSrc(): string {
  const w = globalThis as unknown as { __DF_LOGO_SRC__?: string };
  return w.__DF_LOGO_SRC__ ?? LOGO.src;
}

export function loadImage(src: string): Promise<HTMLImageElement> {
  const hit = images.get(src);
  if (hit) return hit.promise;
  const img = new Image();
  img.decoding = 'async';
  const entry: Entry = { img, status: 'loading', promise: Promise.resolve(img) };
  entry.promise = new Promise<HTMLImageElement>((resolve, reject) => {
    img.onload = () => {
      entry.status = img.naturalWidth > 0 ? 'ok' : 'error';
      if (entry.status === 'error') entry.failedAt = Date.now();
      notify();
      if (entry.status === 'ok') resolve(img);
      else reject(new Error(`Image decoded with zero size: ${src.slice(0, 60)}`));
    };
    img.onerror = () => {
      entry.status = 'error';
      entry.failedAt = Date.now();
      notify();
      reject(new Error(`Failed to load image: ${src.slice(0, 60)}`));
    };
  });
  entry.promise.catch(() => undefined);
  images.set(src, entry);
  img.src = src;
  return entry.promise;
}

/** Synchronous lookup for the renderer. Starts loading if unknown. */
export function getImage(src: string): HTMLImageElement | null {
  const e = images.get(src);
  if (!e) {
    loadImage(src).catch(() => undefined);
    return null;
  }
  return e.status === 'ok' ? e.img : null;
}

export function imageStatus(src: string): 'loading' | 'ok' | 'error' | 'unknown' {
  return images.get(src)?.status ?? 'unknown';
}

/** Forget a cached image (used when retrying the logo). */
export function evictImage(src: string) {
  images.delete(src);
}

const LOGO_RETRY_MS = 4000;

/**
 * Resolve the official mark or reject. A failed load is retried, but at most once per LOGO_RETRY_MS: a failure
 * notifies listeners and triggers re-validation, so retrying on every call would loop without ever reporting.
 */
export async function ensureLogo(): Promise<HTMLImageElement> {
  const src = logoSrc();
  const e = images.get(src);
  if (e?.status === 'error' && Date.now() - (e.failedAt ?? 0) > LOGO_RETRY_MS) evictImage(src);
  return loadImage(src);
}

// ---------------------------------------------------------------- fonts
const BUNDLED_FACES = [
  '800 40px "Inter"', '700 40px "Inter"', '600 40px "Inter"', '500 40px "Inter"', '400 40px "Inter"',
  'italic 500 40px "Fraunces"', 'italic 400 40px "Fraunces"', '600 40px "Fraunces"',
  '600 40px "JetBrains Mono"', '500 40px "JetBrains Mono"', '400 40px "JetBrains Mono"',
  '700 40px "Space Grotesk"', '500 40px "Space Grotesk"',
  '400 40px "Bebas Neue"',
];

let fontsPromise: Promise<void> | null = null;
let fontsReady = false;
export function fontsAreReady() {
  return fontsReady;
}

/** Load every bundled face so canvas text uses real metrics. Always awaited before export. */
export function ensureFonts(): Promise<void> {
  if (fontsPromise) return fontsPromise;
  if (typeof document === 'undefined' || !document.fonts) {
    fontsReady = true;
    return (fontsPromise = Promise.resolve());
  }
  fontsPromise = Promise.all(BUNDLED_FACES.map((f) => document.fonts.load(f, 'AaBb09?').catch(() => [])))
    .then(() => document.fonts.ready)
    .then(() => {
      fontsReady = true;
      notify();
    });
  return fontsPromise;
}

/** Detect whether a (system) font family is installed by comparing glyph widths against fallbacks. */
export function isFontAvailable(family: string): boolean {
  if (typeof document === 'undefined') return false;
  const c = document.createElement('canvas').getContext('2d');
  if (!c) return false;
  const sample = 'mmmmmmmmmmlliWW@#0123456789';
  const widthWith = (stack: string) => {
    c.font = `72px ${stack}`;
    return c.measureText(sample).width;
  };
  return ['monospace', 'serif', 'sans-serif'].some((base) => widthWith(`"${family}", ${base}`) !== widthWith(base));
}

export function brandFontStatus() {
  return {
    sans: isFontAvailable('Helvetica Neue'),
    serif: isFontAvailable('Iowan Old Style'),
    mono: isFontAvailable('SF Mono'),
    stacks: FONT,
  };
}
