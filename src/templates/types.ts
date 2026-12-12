import type { Box } from '../engine/title';
import type { Layer, LayoutClass, LogoPosition, LogoVariant } from '../core/types';
import type { Rng } from '../core/util';

export type Category = 'Technology' | 'Educational' | 'Cinematic' | 'Developer' | 'Marketing';
export type Collection = 'devfoundy' | 'academy' | 'product' | 'educational';

export const CATEGORIES: Category[] = ['Technology', 'Educational', 'Cinematic', 'Developer', 'Marketing'];
export const COLLECTIONS: { id: Collection; label: string; description: string }[] = [
  { id: 'devfoundy', label: 'DevFoundy', description: 'Core channel content: technology, cinematic and developer stories.' },
  { id: 'academy', label: 'DevFoundy Academy', description: 'Course launches and lessons carrying the ACADEMY lockup.' },
  { id: 'product', label: 'Product announcements', description: 'Launches, features and updates.' },
  { id: 'educational', label: 'Educational content', description: 'Explainers built for clarity at thumbnail size.' },
];

export interface TemplateContext {
  w: number;
  h: number;
  lc: LayoutClass;
  safe: { left: number; right: number; top: number; bottom: number; m: number };
  /** Content box inside the safe area. */
  content: Box;
  title: string;
  subtitle: string;
  label: string;
  /** Title word indices to emphasise (from the smart title engine or manual override). */
  emph: number[];
  /** The emphasised words as text, e.g. "QR Codes". */
  keyword: string;
  variant: number;
  /** Alternate hierarchy (variations). */
  alt: boolean;
  /** Alternate typography (variations). */
  fontAlt: boolean;
  rng: Rng;
  seed: number;
  /** Chosen accent colour for this composition. */
  accent: string;
  /** User background override (solid colour) or undefined. */
  background?: string;
  /** User font override for the title or undefined. */
  font?: string;
  /** Box reserved for the protected logo. Never place text over it. */
  logo: Box;
  logoPosition: LogoPosition;
  /** Trim a box so it does not overlap the logo (plus clear space). */
  avoidLogo: (b: Box) => Box;
}

export interface TemplateResult {
  layers: Layer[];
  /** Dark backgrounds use the cream wordmark; light ones the ink wordmark. Final colour is contrast-checked. */
  tone: 'dark' | 'light';
}

export interface TemplateDef {
  id: string;
  name: string;
  category: Category;
  collections: Collection[];
  description: string;
  tags: string[];
  /** Accent colours cycled by variations. First is the default. */
  accents: string[];
  defaultLogo: LogoPosition;
  logoVariant?: LogoVariant;
  /** Example title used for gallery previews. */
  sample: string;
  sampleSubtitle?: string;
  compose: (ctx: TemplateContext) => TemplateResult;
}
