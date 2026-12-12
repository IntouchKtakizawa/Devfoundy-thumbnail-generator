/** Layer builders used by templates. Defaults keep template code short and readable. */
import type { EllipseLayer, ImageLayer, Paint, PatternLayer, PolyLayer, RectLayer, TextLayer } from './types';

type Geo = { x: number; y: number; w: number; h: number };
const base = (id: string, name: string, g: Geo) => ({
  id,
  name,
  x: g.x,
  y: g.y,
  w: g.w,
  h: g.h,
  rotation: 0,
  opacity: 1,
  visible: true,
  locked: false,
  origin: 'template' as const,
});

export function rect(id: string, g: Geo, fill: Paint, extra: Partial<RectLayer> = {}): RectLayer {
  return { ...base(id, extra.name ?? 'Shape', g), type: 'rect', fill, role: 'decor', ...extra };
}

export function bg(id: string, w: number, h: number, fill: Paint, extra: Partial<RectLayer> = {}): RectLayer {
  return { ...base(id, 'Background', { x: 0, y: 0, w, h }), type: 'rect', fill, role: 'background', ...extra };
}

export function ellipse(id: string, g: Geo, fill: Paint, extra: Partial<EllipseLayer> = {}): EllipseLayer {
  return { ...base(id, extra.name ?? 'Ellipse', g), type: 'ellipse', fill, role: 'decor', ...extra };
}

export function poly(id: string, g: Geo, points: number[], extra: Partial<PolyLayer> = {}): PolyLayer {
  return { ...base(id, extra.name ?? 'Path', g), type: 'poly', points, closed: true, role: 'decor', ...extra };
}

export function line(id: string, g: Geo, points: number[], color: string, width: number, extra: Partial<PolyLayer> = {}): PolyLayer {
  return { ...base(id, extra.name ?? 'Line', g), type: 'poly', points, closed: false, stroke: { color, width }, role: 'decor', ...extra };
}

export function pattern(id: string, g: Geo, kind: string, colors: string[], seed: number, params: PatternLayer['params'] = {}, extra: Partial<PatternLayer> = {}): PatternLayer {
  return { ...base(id, extra.name ?? kindLabel(kind), g), type: 'pattern', kind, colors, seed, params, role: 'decor', ...extra };
}

export function text(id: string, g: Geo, value: string, extra: Partial<TextLayer> = {}): TextLayer {
  return {
    ...base(id, extra.name ?? 'Text', g),
    type: 'text',
    text: value,
    font: 'sans',
    weight: 800,
    maxSize: 120,
    minSize: 28,
    lineHeight: 1.04,
    tracking: -0.04,
    color: '#f7f2e4',
    align: 'left',
    valign: 'top',
    role: 'label',
    ...extra,
  };
}

export function image(id: string, g: Geo, src: string, extra: Partial<ImageLayer> = {}): ImageLayer {
  return { ...base(id, extra.name ?? 'Image', g), type: 'image', src, fit: 'cover', role: 'media', ...extra };
}

function kindLabel(kind: string) {
  return kind.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase());
}

export const linear = (angle: number, ...colors: string[]): Paint => ({
  type: 'linear',
  angle,
  stops: colors.map((c, i) => [colors.length === 1 ? 0 : i / (colors.length - 1), c]),
});
export const radial = (cx: number, cy: number, r: number, ...colors: string[]): Paint => ({
  type: 'radial',
  cx,
  cy,
  r,
  stops: colors.map((c, i) => [colors.length === 1 ? 0 : i / (colors.length - 1), c]),
});
