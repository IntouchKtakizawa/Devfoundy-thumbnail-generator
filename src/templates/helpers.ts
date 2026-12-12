/** Shared building blocks for templates: title/subtitle/label layers and aspect-aware regions. */
import { C } from '../brand/tokens';
import { pattern, text } from '../core/kit';
import type { EmphasisMode, Layer, TextLayer } from '../core/types';
import type { Box } from '../engine/title';
import type { TemplateContext } from './types';

export interface TitleOpts {
  font?: string;
  weight?: number;
  color?: string;
  italic?: boolean;
  uppercase?: boolean;
  align?: TextLayer['align'];
  valign?: TextLayer['valign'];
  /** Max font size as a fraction of the shorter side. */
  max?: number;
  min?: number;
  lineHeight?: number;
  tracking?: number;
  maxLines?: number;
  mode?: EmphasisMode;
  emphColor?: string;
  emphFont?: string;
  emphScale?: number;
  emphWeight?: number;
  emphItalic?: boolean;
  boxText?: string;
  isolate?: boolean;
  shadow?: TextLayer['shadow'];
  stroke?: TextLayer['stroke'];
  id?: string;
}

export function titleLayer(ctx: TemplateContext, box: Box, o: TitleOpts = {}): TextLayer {
  const s = Math.min(ctx.w, ctx.h);
  const b = ctx.avoidLogo(box);
  const mode = o.mode ?? 'color';
  return text(o.id ?? 'title', b, ctx.title, {
    name: 'Title',
    role: 'title',
    font: ctx.font ?? o.font ?? 'sans',
    weight: o.weight ?? 800,
    italic: o.italic,
    color: o.color ?? C.cream,
    uppercase: o.uppercase,
    align: o.align ?? 'left',
    valign: o.valign ?? 'middle',
    maxSize: Math.round(s * (o.max ?? 0.2)),
    minSize: Math.round(s * (o.min ?? 0.045)),
    lineHeight: o.lineHeight ?? 1.02,
    tracking: o.tracking ?? -0.045,
    maxLines: o.maxLines ?? 5,
    isolateEmphasis: o.isolate,
    shadow: o.shadow,
    stroke: o.stroke,
    emphasis: ctx.emph.length
      ? {
          words: ctx.emph,
          mode,
          color: o.emphColor ?? ctx.accent,
          font: o.emphFont ?? (mode === 'serif' ? 'serif' : undefined),
          italic: o.emphItalic,
          weight: o.emphWeight,
          scale: o.emphScale ?? (mode === 'scale' ? 1.35 : 1),
          boxText: o.boxText,
        }
      : undefined,
  });
}

export function subtitleLayer(ctx: TemplateContext, box: Box, o: Partial<TextLayer> & { size?: number } = {}): TextLayer | null {
  if (!ctx.subtitle) return null;
  const s = Math.min(ctx.w, ctx.h);
  const size = Math.round(s * (o.size ?? 0.042));
  return text('subtitle', ctx.avoidLogo(box), ctx.subtitle, {
    name: 'Subtitle',
    role: 'subtitle',
    font: 'sans',
    weight: 500,
    maxSize: size,
    minSize: Math.round(size * 0.6),
    lineHeight: 1.25,
    tracking: -0.01,
    color: C.cream,
    opacity: 0.82,
    maxLines: 3,
    valign: 'top',
    ...o,
  });
}

/** Mono uppercase eyebrow with the brand asterisk, the house style from the carousel and film. */
export function labelLayers(ctx: TemplateContext, x: number, y: number, value: string, o: { color?: string; star?: string; size?: number; w?: number; align?: 'left' | 'center' } = {}): Layer[] {
  const s = Math.min(ctx.w, ctx.h);
  const size = Math.round(s * (o.size ?? 0.026));
  const star = o.star ?? ctx.accent;
  const w = o.w ?? ctx.w * 0.6;
  const label = (ctx.label || value).toUpperCase();
  const box = ctx.avoidLogo({ x, y, w, h: size * 1.5 });
  if (o.align === 'center') {
    return [
      text('label', { x: box.x, y: box.y, w: box.w, h: size * 1.5 }, `✱ ${label}`, {
        name: 'Label', role: 'label', font: 'mono', weight: 600, maxSize: size, minSize: Math.round(size * 0.7), tracking: 0.22,
        color: o.color ?? C.cream, align: 'center', valign: 'middle', maxLines: 1,
        emphasis: { words: [0], mode: 'color', color: star },
      }),
    ];
  }
  return [
    pattern('label-star', { x: box.x, y: box.y + size * 0.25, w: size, h: size }, 'asterisk', [star], 1, {}, { name: 'Label mark' }),
    text('label', { x: box.x + size * 1.6, y: box.y, w: box.w - size * 1.6, h: size * 1.5 }, label, {
      name: 'Label', role: 'label', font: 'mono', weight: 600, maxSize: size, minSize: Math.round(size * 0.7), tracking: 0.22,
      color: o.color ?? C.cream, valign: 'middle', maxLines: 1,
    }),
  ];
}

/** Split the content area into a text region and an art region, adapting to the aspect ratio. */
export function split(ctx: TemplateContext, textShare = 0.56, artSide: 'end' | 'start' = 'end'): { text: Box; art: Box } {
  const c = ctx.content;
  if (ctx.lc === 'landscape') {
    const tw = c.w * textShare;
    const gap = c.w * 0.04;
    const t = { x: artSide === 'end' ? c.x : c.x + c.w - tw, y: c.y, w: tw, h: c.h };
    const a = { x: artSide === 'end' ? c.x + tw + gap : c.x, y: c.y, w: c.w - tw - gap, h: c.h };
    return { text: t, art: a };
  }
  const share = ctx.lc === 'square' ? 0.5 : ctx.lc === 'portrait' ? 0.5 : 0.48;
  const th = c.h * share;
  const gap = c.h * 0.04;
  const t = { x: c.x, y: artSide === 'end' ? c.y : c.y + c.h - th, w: c.w, h: th };
  const a = { x: c.x, y: artSide === 'end' ? c.y + th + gap : c.y, w: c.w, h: c.h - th - gap };
  return { text: t, art: a };
}

/** Fit a box of a given aspect inside a region, centred. */
export function fit(region: Box, aspect: number, scale = 1): Box {
  let w = region.w * scale;
  let h = w / aspect;
  if (h > region.h * scale) {
    h = region.h * scale;
    w = h * aspect;
  }
  return { x: region.x + (region.w - w) / 2, y: region.y + (region.h - h) / 2, w, h };
}

export function inset(b: Box, dx: number, dy = dx): Box {
  return { x: b.x + dx, y: b.y + dy, w: b.w - dx * 2, h: b.h - dy * 2 };
}

export const compact = <T,>(arr: (T | null | undefined | false)[]): T[] => arr.filter(Boolean) as T[];

/** Vertical stack: title box sized to remaining space after label and subtitle. */
export function stack(ctx: TemplateContext, region: Box, o: { label?: boolean; subtitle?: boolean; gap?: number } = {}) {
  const s = Math.min(ctx.w, ctx.h);
  const labelH = o.label === false ? 0 : s * 0.05;
  const subH = o.subtitle === false || !ctx.subtitle ? 0 : s * 0.13;
  const gap = o.gap ?? s * 0.025;
  const title = { x: region.x, y: region.y + labelH, w: region.w, h: region.h - labelH - subH - (subH ? gap : 0) };
  const sub = { x: region.x, y: title.y + title.h + gap, w: region.w, h: subH };
  return { labelY: region.y, title, sub };
}
