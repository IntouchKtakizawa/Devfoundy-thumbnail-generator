/** Scene document model. Everything (editor, previews, variations, batch, export) renders from these types. */

export type Stop = [offset: number, color: string];
export type Paint =
  | string
  | { type: 'linear'; angle: number; stops: Stop[] }
  | { type: 'radial'; cx: number; cy: number; r: number; stops: Stop[] };

export interface Shadow {
  color: string;
  blur: number;
  x: number;
  y: number;
}

export interface BaseLayer {
  id: string;
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
  rotation: number;
  opacity: number;
  visible: boolean;
  locked: boolean;
  /** 'template' layers are recomposed from the template; 'user' layers are kept verbatim. */
  origin: 'template' | 'user';
  shadow?: Shadow;
  blur?: number;
  blend?: GlobalCompositeOperation;
  /** Marks a layer that participates in collision checks against the title. */
  role?: 'background' | 'decor' | 'title' | 'subtitle' | 'label' | 'media' | 'brand';
}

export interface RectLayer extends BaseLayer {
  type: 'rect';
  fill: Paint;
  radius?: number;
  stroke?: { color: string; width: number; dash?: number[] };
}

export interface EllipseLayer extends BaseLayer {
  type: 'ellipse';
  fill: Paint;
  stroke?: { color: string; width: number; dash?: number[] };
}

export interface PolyLayer extends BaseLayer {
  type: 'poly';
  /** Normalised points [x0,y0,x1,y1,...] in 0..1 of the layer box. */
  points: number[];
  closed: boolean;
  fill?: Paint;
  stroke?: { color: string; width: number; dash?: number[]; cap?: CanvasLineCap };
}

export type EmphasisMode = 'color' | 'serif' | 'box' | 'underline' | 'outline' | 'scale';

export interface TextLayer extends BaseLayer {
  type: 'text';
  text: string;
  font: string; // FontKey or raw CSS family stack
  weight: number;
  italic?: boolean;
  /** When set, the engine fits the text into the box between min and max. */
  maxSize: number;
  minSize: number;
  lineHeight: number;
  tracking: number; // em
  color: Paint;
  align: 'left' | 'center' | 'right';
  valign: 'top' | 'middle' | 'bottom';
  uppercase?: boolean;
  maxLines?: number;
  /** Indices of words (in the whitespace-split text) to emphasise. */
  emphasis?: {
    words: number[];
    mode: EmphasisMode;
    color: string;
    font?: string;
    italic?: boolean;
    weight?: number;
    /** Size multiplier for emphasised words (used by 'scale' mode and keyword-on-own-line layouts). */
    scale?: number;
    /** Text colour inside 'box' mode. */
    boxText?: string;
  };
  /** Force each emphasised keyword onto its own line (hierarchy layouts). */
  isolateEmphasis?: boolean;
  balance?: boolean;
  stroke?: { color: string; width: number };
}

export interface ImageLayer extends BaseLayer {
  type: 'image';
  src: string;
  fit: 'cover' | 'contain' | 'fill';
  radius?: number;
  grayscale?: boolean;
  tint?: { color: string; alpha: number };
}

export interface PatternLayer extends BaseLayer {
  type: 'pattern';
  kind: string;
  seed: number;
  colors: string[];
  params?: Record<string, number | string | boolean>;
}

export type LogoVariant = 'lockup' | 'academy' | 'mark';
export type LogoPosition = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';

export interface LogoLayer extends BaseLayer {
  type: 'logo';
  protected: true;
  variant: LogoVariant;
  position: LogoPosition;
  /** Wordmark colour chosen for contrast. */
  textColor: string;
  plate: boolean;
  /** Mark size as a ratio of the shorter canvas side. */
  sizeRatio: number;
}

export type Layer = RectLayer | EllipseLayer | PolyLayer | TextLayer | ImageLayer | PatternLayer | LogoLayer;
export type LayerType = Layer['type'];

export interface Format {
  id: FormatId;
  label: string;
  w: number;
  h: number;
}
export type FormatId = 'yt' | 'yt-hd' | 'ig-square' | 'ig-portrait' | 'story' | 'custom';

export type LayoutClass = 'landscape' | 'square' | 'portrait' | 'tall';

export interface SourceInput {
  templateId: string;
  title: string;
  subtitle: string;
  /** Optional label (eyebrow / category / episode). Templates generate one if empty. */
  label: string;
  /** Manual keyword override: words of the title to emphasise. Empty = automatic. */
  keywords: string[];
  seed: number;
  /** 0 = primary composition, 1..4 = variations. */
  variant: number;
  accent?: string;
  background?: string;
  font?: string;
  logoPosition?: LogoPosition;
  logoVariant?: LogoVariant;
  logoSize?: number;
}

/** Partial patch over any layer kind (keys are validated by the editor, not the type system). */
export type LayerOverride = Record<string, unknown> & { deleted?: boolean };

export interface ProjectDoc {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
  format: Format;
  source: SourceInput;
  overrides: Record<string, LayerOverride>;
  userLayers: Layer[];
  /** Explicit z-order of non-logo layer ids, bottom to top. Missing ids keep template order. */
  order: string[];
  favourite?: boolean;
  thumbnail?: string;
  version: 1;
}

export interface Scene {
  w: number;
  h: number;
  layers: Layer[];
}
