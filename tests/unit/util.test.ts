import { describe, expect, it } from 'vitest';
import { contrast, customFormat, exportFilename, FORMATS, layoutClass, safeArea, slugify } from '../../src/core/util';

describe('utilities', () => {
  it('builds the spec filename', () => {
    expect(exportFilename('Why Bugs Are Called Bugs', 1280, 720, 'png')).toBe('devfoundy-why-bugs-are-called-bugs-1280x720.png');
    expect(exportFilename('TCP vs. UDP: Which?', 1080, 1920, 'webp', 'v2')).toBe('devfoundy-tcp-vs-udp-which-v2-1080x1920.webp');
  });

  it('slugifies punctuation, accents and symbols', () => {
    expect(slugify('Café & Crème — 100%!')).toBe('cafe-and-creme-100');
    expect(slugify('???')).toBe('untitled');
  });

  it('ships the five required formats', () => {
    expect(FORMATS.map((f) => `${f.w}x${f.h}`)).toEqual(['1280x720', '1920x1080', '1080x1080', '1080x1350', '1080x1920']);
  });

  it('clamps custom formats', () => {
    const f = customFormat(10, 99999);
    expect(f.w).toBeGreaterThanOrEqual(320);
    expect(f.h).toBeLessThanOrEqual(4096);
  });

  it('classifies aspect ratios and reserves 9:16 UI chrome', () => {
    expect(layoutClass(1280, 720)).toBe('landscape');
    expect(layoutClass(1080, 1080)).toBe('square');
    expect(layoutClass(1080, 1920)).toBe('tall');
    const s = safeArea(1080, 1920);
    expect(s.bottom).toBeGreaterThan(s.top);
    expect(s.right).toBeGreaterThan(s.left);
  });

  it('computes WCAG contrast', () => {
    expect(contrast('#000000', '#ffffff')).toBeCloseTo(21, 0);
    expect(contrast('#fb633e', '#fb633e')).toBeCloseTo(1, 5);
  });
});
