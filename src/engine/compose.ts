/** Composition pipeline: ProjectDoc -> Scene. Pure apart from the optional canvas-based logo contrast sampling. */
import type { Layer, LogoLayer, ProjectDoc, Scene, SourceInput } from '../core/types';
import { hashString, layoutClass, mulberry32, safeArea } from '../core/util';
import { getTemplate } from '../templates/registry';
import type { TemplateContext, TemplateDef } from '../templates/types';
import { avoidBox, decideContrast, enforceLogo, logoClearBox, makeLogoLayer, sampleUnderLogo, LOGO_ID } from './logo';
import { pickKeywords, tokenize } from './title';

export interface VariantKnobs {
  accentIndex: number;
  keywordIndex: number;
  seedOffset: number;
  alt: boolean;
  fontAlt: boolean;
}

/** Each variation changes a different dimension so the five compositions are genuinely different. */
export function variantKnobs(variant: number): VariantKnobs {
  switch (variant % 5) {
    case 1:
      return { accentIndex: 1, keywordIndex: 0, seedOffset: 101, alt: true, fontAlt: false }; // hierarchy + accent
    case 2:
      return { accentIndex: 0, keywordIndex: 1, seedOffset: 202, alt: false, fontAlt: true }; // keyword + typography
    case 3:
      return { accentIndex: 2, keywordIndex: 0, seedOffset: 303, alt: false, fontAlt: false }; // accent + background composition
    case 4:
      return { accentIndex: 1, keywordIndex: 2, seedOffset: 404, alt: true, fontAlt: true }; // everything shifts
    default:
      return { accentIndex: 0, keywordIndex: 0, seedOffset: 0, alt: false, fontAlt: false };
  }
}

export function buildContext(def: TemplateDef, src: SourceInput, w: number, h: number): TemplateContext {
  const knobs = variantKnobs(src.variant);
  const title = src.title.trim() || def.sample;
  const kw = pickKeywords(title, src.keywords);
  const emph = src.keywords.length ? kw.indices : kw.candidates[Math.min(knobs.keywordIndex, kw.candidates.length - 1)] ?? kw.indices;
  const tokens = tokenize(title);
  const keyword = emph.map((i) => tokens[i]?.text ?? '').join(' ').replace(/[?.!,:;]+$/, '');
  const position = src.logoPosition ?? def.defaultLogo;
  const variant = src.logoVariant ?? def.logoVariant ?? 'lockup';
  const proto = makeLogoLayer(w, h, position, variant, src.logoSize);
  const logo = logoClearBox(proto, w, h);
  const safe = safeArea(w, h);
  const seed = (src.seed + knobs.seedOffset) >>> 0;
  return {
    w,
    h,
    lc: layoutClass(w, h),
    safe,
    content: { x: safe.left, y: safe.top, w: w - safe.left - safe.right, h: h - safe.top - safe.bottom },
    title,
    subtitle: src.subtitle.trim(),
    label: src.label.trim(),
    emph,
    keyword,
    variant: src.variant,
    alt: knobs.alt,
    fontAlt: knobs.fontAlt,
    rng: mulberry32(seed ^ hashString(def.id)),
    seed,
    accent: src.accent ?? def.accents[knobs.accentIndex % def.accents.length],
    background: src.background,
    font: src.font,
    logo,
    logoPosition: position,
    avoidLogo: (b) => avoidBox(b, logo),
  };
}

export interface ComposeOptions {
  /** Canvas draw function for contrast sampling (omitted in pure/unit contexts). */
  draw?: (ctx: CanvasRenderingContext2D, s: Scene) => void;
}

/** Compose a full scene for a document: template layers + overrides + user layers + protected logo. */
export function composeScene(doc: Pick<ProjectDoc, 'format' | 'source' | 'overrides' | 'userLayers' | 'order'>, opts: ComposeOptions = {}): Scene {
  const { w, h } = doc.format;
  const def = getTemplate(doc.source.templateId);
  const ctx = buildContext(def, doc.source, w, h);
  const result = def.compose(ctx);

  // apply overrides to template layers
  const layers: Layer[] = [];
  for (const l of result.layers) {
    const o = doc.overrides[l.id];
    if (o?.deleted) continue;
    layers.push(o ? ({ ...l, ...o, id: l.id, type: l.type, origin: 'template' } as Layer) : l);
  }
  for (const u of doc.userLayers) if (u.type !== 'logo') layers.push(u);

  // z-order
  let ordered = layers;
  if (doc.order.length) {
    const idx = new Map(doc.order.map((id, i) => [id, i]));
    const known = layers.filter((l) => idx.has(l.id)).sort((a, b) => idx.get(a.id)! - idx.get(b.id)!);
    if (known.length) {
      const unknown = layers.filter((l) => !idx.has(l.id));
      ordered = [...known, ...unknown];
    }
  }

  const variant = doc.source.logoVariant ?? def.logoVariant ?? 'lockup';
  const position = doc.source.logoPosition ?? def.defaultLogo;
  let logo: LogoLayer = makeLogoLayer(w, h, position, variant, doc.source.logoSize, result.tone, false);
  let scene: Scene = { w, h, layers: enforceLogo([...ordered.filter((l) => l.id !== LOGO_ID), logo], w, h) };
  if (opts.draw) {
    const sample = sampleUnderLogo(scene, logo, opts.draw);
    if (sample) {
      const d = decideContrast(sample, variant);
      logo = makeLogoLayer(w, h, position, variant, doc.source.logoSize, result.tone, d.plate);
      logo.textColor = d.textColor;
      scene = { w, h, layers: enforceLogo([...ordered, logo], w, h) };
    }
  }
  return scene;
}

/** Template layers only (used by the layer panel to know which ids came from the template). */
export function templateLayerIds(doc: Pick<ProjectDoc, 'format' | 'source'>): string[] {
  const def = getTemplate(doc.source.templateId);
  return def.compose(buildContext(def, doc.source, doc.format.w, doc.format.h)).layers.map((l) => l.id);
}
