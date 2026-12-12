import { describe, expect, it } from 'vitest';
import { layoutText, pickKeywords, tokenize, type LayoutRequest } from '../../src/engine/title';
import { approxMeasure } from './measure';
import { TITLES } from './fixtures';

const words = (title: string, idx: number[]) => idx.map((i) => tokenize(title)[i].text.replace(/[?.!,:;]+$/, '')).join(' ');

const req = (text: string, over: Partial<LayoutRequest> = {}): LayoutRequest => ({
  text,
  width: 1000,
  height: 420,
  font: { family: 'sans', weight: 800 },
  emphasis: pickKeywords(text).indices,
  maxSize: 160,
  minSize: 30,
  lineHeight: 1.05,
  tracking: 0,
  ...over,
});

describe('keyword selection', () => {
  it('picks the technical concept, not filler words', () => {
    expect(words('Why Bugs Are Called Bugs', pickKeywords('Why Bugs Are Called Bugs').indices)).toBe('Bugs Bugs');
    expect(words('How QR Codes Actually Work', pickKeywords('How QR Codes Actually Work').indices)).toBe('QR Codes');
  });

  it('keeps acronym + noun compounds together', () => {
    expect(words('Why AI Models Hallucinate', pickKeywords('Why AI Models Hallucinate').indices)).toBe('AI Models');
    expect(words('The CPU Cache Explained', pickKeywords('The CPU Cache Explained').indices)).toBe('CPU Cache');
  });

  it('never emphasises the entire title when it has three or more words', () => {
    for (const t of TITLES) {
      const n = tokenize(t).length;
      const k = pickKeywords(t);
      if (n > 2) expect(k.indices.length).toBeLessThan(n);
      expect(k.indices.length).toBeGreaterThan(0);
    }
  });

  it('honours manual keyword overrides', () => {
    const k = pickKeywords('How QR Codes Actually Work', ['work']);
    expect(words('How QR Codes Actually Work', k.indices)).toBe('Work');
  });

  it('offers multiple distinct candidates for variations', () => {
    const k = pickKeywords('TCP vs. UDP: Which One Should You Use?');
    expect(k.candidates.length).toBeGreaterThan(1);
    expect(new Set(k.candidates.map((c) => c.join(','))).size).toBe(k.candidates.length);
  });

  it('is deterministic', () => {
    for (const t of TITLES) expect(pickKeywords(t)).toEqual(pickKeywords(t));
  });
});

describe('title layout', () => {
  it('fits every QA title inside the box without changing its words', () => {
    for (const t of TITLES) {
      const r = req(t);
      const lay = layoutText(r, approxMeasure);
      expect(lay.overflow, t).toBe(false);
      expect(lay.width).toBeLessThanOrEqual(r.width + 0.5);
      expect(lay.height).toBeLessThanOrEqual(r.height + 0.5);
      expect(lay.size).toBeGreaterThanOrEqual(r.minSize);
      const rebuilt = lay.lines.flatMap((l) => l.words.map((w) => w.text)).join(' ');
      expect(rebuilt).toBe(tokenize(t).map((x) => x.text).join(' '));
    }
  });

  it('sets short titles larger than long ones', () => {
    const short = layoutText(req('Git'), approxMeasure);
    const long = layoutText(req(TITLES[5]), approxMeasure);
    expect(short.size).toBeGreaterThan(long.size * 1.5);
    expect(short.size).toBeLessThanOrEqual(160);
  });

  it('respects maxLines', () => {
    const lay = layoutText(req(TITLES[21], { maxLines: 3, minSize: 10 }), approxMeasure);
    expect(lay.lines.length).toBeLessThanOrEqual(3);
  });

  it('isolates emphasis on its own lines when asked', () => {
    const t = 'How QR Codes Actually Work';
    const lay = layoutText(req(t, { isolateEmphasis: true, width: 1400 }), approxMeasure);
    for (const line of lay.lines) {
      const kinds = new Set(line.words.map((w) => w.emph));
      expect(kinds.size).toBe(1);
    }
  });

  it('shrinks below the template minimum instead of overflowing a tiny box', () => {
    const lay = layoutText(req(TITLES[21], { width: 300, height: 120, minSize: 40 }), approxMeasure);
    expect(lay.size).toBeLessThan(40);
    expect(lay.width).toBeLessThanOrEqual(300.5);
  });

  it('flags overflow when a single word cannot fit at any size', () => {
    const lay = layoutText(req('Supercalifragilisticexpialidocious', { width: 40, height: 20, minSize: 30 }), approxMeasure);
    expect(lay.overflow).toBe(true);
  });
});
