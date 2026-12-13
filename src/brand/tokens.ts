/**
 * DevFoundy brand tokens.
 *
 * Source of truth: IntouchKtakizawa/Devfoundy-content-formula
 *   - components/brand/tokens.ts (colours, font stacks, Academy URL)
 *   - docs/BRAND_GUIDELINES.md (usage rules)
 *   - carousel/assets/mark.svg (the official mark, copied byte-for-byte to public/brand/mark.svg)
 * Do not invent new brand colours here; template-specific colours belong in the template.
 */

export const C = {
  orange: '#fb633e',
  orangeSoft: '#ffb482',
  blue: '#3339a9',
  blueLight: '#c0bbff',
  band: '#292e93',
  night: '#0d0c11',
  night2: '#1a191e',
  nightLine: '#524e57',
  cream: '#f7f2e4',
  paper: '#faf8f1',
  surface: '#fffdf6',
  panel: '#eeece3',
  ink: '#212023',
  inkSoft: '#3a383d',
  muted: '#5c585b',
  line: '#cbc7bc',
  markBars: '#201f22',
  // Hard-coded in the original film scene code (documented in BRAND_GUIDELINES.md)
  indigo: '#8e92ff',
  indigoDeep: '#0b0c26',
  indigoLine: '#9ea2ff',
  terrain: '#6f73f0',
} as const;

/** School colours used across Academy course art, chips and node colours. */
export const SCHOOL = {
  ai: '#ae9de9',
  programming: '#c7db7b',
  cs: '#8fb7ef',
  creative: '#f398aa',
  professional: '#f2c36b',
  education: '#7fd1b9',
} as const;

export const PRIMARY_COLOURS = [
  { name: 'Orange', token: 'orange', hex: C.orange, use: 'Mark tile, energy accent words, CTA' },
  { name: 'Brand blue', token: 'blue', hex: C.blue, use: 'Brand surfaces, light-mode accent words' },
  { name: 'Night', token: 'night', hex: C.night, use: 'Default dark stage' },
  { name: 'Cream', token: 'cream', hex: C.cream, use: 'Primary text on dark' },
] as const;

export const SECONDARY_COLOURS = [
  { name: 'Orange soft', token: 'orangeSoft', hex: C.orangeSoft, use: 'Secondary warm accent' },
  { name: 'Blue light', token: 'blueLight', hex: C.blueLight, use: 'Serif accent words on dark' },
  { name: 'Band', token: 'band', hex: C.band, use: 'Deep blue gradient end' },
  { name: 'Night 2', token: 'night2', hex: C.night2, use: 'Dark UI surfaces' },
  { name: 'Paper', token: 'paper', hex: C.paper, use: 'Light stage' },
  { name: 'Ink', token: 'ink', hex: C.ink, use: 'Text on light' },
  { name: 'Indigo', token: 'indigo', hex: C.indigo, use: 'Glow, rim light' },
] as const;

export const APPROVED_GRADIENTS = [
  { name: 'Night fall', stops: [C.night, C.indigoDeep] as const, angle: 160 },
  { name: 'Brand band', stops: [C.blue, C.band] as const, angle: 180 },
  { name: 'Indigo glow', stops: [C.band, C.night] as const, angle: 200 },
  { name: 'Ember', stops: [C.orange, C.orangeSoft] as const, angle: 135 },
  { name: 'Paper warm', stops: [C.paper, '#f6e9dc'] as const, angle: 170 },
] as const;

/**
 * Font stacks. The brand faces (Helvetica Neue, Iowan Old Style, SF Mono) are macOS system fonts and are
 * NOT redistributable, so they are never bundled. Each stack names the brand face first and an OFL-licensed
 * bundled fallback second so exports stay stable on machines without the brand fonts. The Brand Kit view
 * reports which face is actually in use.
 */
export const FONT = {
  sans: '"Helvetica Neue", "Inter", Helvetica, Arial, sans-serif',
  serif: '"Iowan Old Style", "Fraunces", "Palatino Linotype", Palatino, Georgia, serif',
  mono: '"SF Mono", "JetBrains Mono", ui-monospace, Menlo, Consolas, monospace',
  grotesk: '"Space Grotesk", "Helvetica Neue", "Inter", sans-serif',
  condensed: '"Bebas Neue", "Helvetica Neue", "Inter", sans-serif',
} as const;

export type FontKey = keyof typeof FONT;

export const FONT_LABELS: Record<FontKey, { label: string; brand: string; fallback: string; role: string }> = {
  sans: { label: 'Brand Sans', brand: 'Helvetica Neue', fallback: 'Inter', role: 'Headlines, wordmark (800, tight tracking)' },
  serif: { label: 'Brand Serif', brand: 'Iowan Old Style', fallback: 'Fraunces', role: 'One italic accent word per line' },
  mono: { label: 'Brand Mono', brand: 'SF Mono', fallback: 'JetBrains Mono', role: 'Labels, numerals, code (uppercase +0.22em)' },
  grotesk: { label: 'Space Grotesk', brand: 'Space Grotesk', fallback: 'Space Grotesk', role: 'Secondary display (developer templates)' },
  condensed: { label: 'Bebas Neue', brand: 'Bebas Neue', fallback: 'Bebas Neue', role: 'Condensed display (trailer / news templates)' },
};

export const ACADEMY_URL = 'https://devfoundyacadamy.is-cool.dev/'; // spelling intentional, as supplied by the brand owner
export const ACADEMY_URL_SHORT = 'devfoundyacadamy.is-cool.dev';
export const WEBSITE_URL = 'https://devfoundy.devfoundy.workers.dev/';

export const LOGO = {
  src: `${import.meta.env.BASE_URL}brand/mark.svg`,
  /** Wordmark is "DevFoundy" followed by an orange full stop (BRAND_GUIDELINES.md). */
  wordmark: 'DevFoundy',
  /** Clear space around the lockup as a fraction of the mark size. */
  clearSpace: 0.5,
  /** Minimum mark size as a fraction of the shorter canvas side. */
  minSizeRatio: 0.045,
  maxSizeRatio: 0.12,
} as const;

export const LOGO_RULES = [
  'Every thumbnail carries the official DevFoundy mark. The branding layer cannot be deleted, hidden, faded or moved off-canvas.',
  'Never recolour or tint the orange tile. On low-contrast backgrounds a dark backing plate is added automatically instead.',
  'Approved variants only: the mark + "DevFoundy." wordmark lockup, the lockup with the ACADEMY tag, or the mark alone.',
  'Keep clear space of half the mark size around the lockup. The logo always renders above every other layer.',
  'Approved positions: top-left, top-right, bottom-left, bottom-right.',
] as const;

export const DEFAULT_EXPORT = {
  format: 'png' as const,
  quality: 0.92,
  scale: 1,
  youtubeSafe: true,
};
