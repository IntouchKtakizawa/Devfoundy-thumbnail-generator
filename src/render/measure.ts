import type { Measurer } from '../engine/title';

let ctx: CanvasRenderingContext2D | null = null;
const memo = new Map<string, number>();

/** Canvas-backed measurer for the title engine. Results are memoised per (font, text). */
export const canvasMeasure: Measurer = (text, font) => {
  const k = font + '\u0000' + text;
  const hit = memo.get(k);
  if (hit !== undefined) return hit;
  if (!ctx) {
    const c = document.createElement('canvas');
    ctx = c.getContext('2d');
  }
  if (!ctx) return text.length * 50;
  ctx.font = font;
  const w = ctx.measureText(text).width;
  if (memo.size > 20000) memo.clear();
  memo.set(k, w);
  return w;
};

/** Must be called after web fonts finish loading: cached widths from fallback faces would be wrong. */
export function resetMeasureCache() {
  memo.clear();
}
