import { describe, expect, it } from 'vitest';
import type { Layer, ProjectDoc, TextLayer } from '../../src/core/types';
import { customFormat, FORMATS } from '../../src/core/util';
import { composeScene } from '../../src/engine/compose';
import { LOGO_ID } from '../../src/engine/logo';
import { validateScene } from '../../src/engine/validate';
import { makeDoc } from '../../src/store/studio';
import { allTemplates, getTemplate } from '../../src/templates/registry';
import { CATEGORIES } from '../../src/templates/types';
import { TITLES } from './fixtures';

const SPEC_NAMES: Record<string, string[]> = {
  technology: ['Futuristic Technology', 'Cyber Grid', 'AI Intelligence', 'Neural Network', 'Circuit Board', 'Digital Infrastructure', 'Quantum Computing', 'Terminal Interface'],
  educational: ['Clean Educational', 'Computer Science Explained', 'Did You Know', 'Science Explained', 'Mathematics Explained', 'Visual Learning', 'Concept Breakdown', 'Academic Minimalism'],
  cinematic: ['The Future Is Built', 'Cinematic Dark', 'Epic Technology', 'Dramatic Spotlight', 'High Contrast Trailer', 'Atmospheric Gradient', 'Documentary', 'Product Reveal'],
  developer: ['Code Editor', 'GitHub Inspired', 'Developer Workspace', 'Software Architecture', 'Debugging', 'Programming Tutorial', 'Open Source', 'System Design'],
  marketing: ['Product Announcement', 'New Course Launch', 'DevFoundy Academy', 'Feature Announcement', 'Major Update', 'Premium Minimalist', 'Bold Typography', 'Breaking Technology News'],
};

const ALL_FORMATS = [...FORMATS, customFormat(1500, 500), customFormat(800, 1200)];
const doc = (templateId: string, title: string, f = FORMATS[0], variant = 0, subtitle = ''): ProjectDoc =>
  makeDoc({ templateId, title, subtitle, format: f, variant, seed: 1234 });

const errors = (d: ProjectDoc) => validateScene(composeScene(d)).filter((i) => i.level === 'error');
const fitWarnings = (d: ProjectDoc) =>
  validateScene(composeScene(d)).filter((i) => i.code === 'TEXT_OVERFLOW' || i.code === 'TEXT_OFF_CANVAS');

describe('template registry', () => {
  it('registers the 40 templates named in the spec, 8 per category', () => {
    const t = allTemplates();
    expect(t.length).toBe(40);
    expect(new Set(t.map((x) => x.id)).size).toBe(40);
    for (const c of CATEGORIES) {
      const names = t.filter((x) => x.category === c.id).map((x) => x.name);
      expect(names.sort(), c.id).toEqual([...SPEC_NAMES[c.id]].sort());
    }
  });

  it('every template has metadata the gallery needs', () => {
    for (const t of allTemplates()) {
      expect(t.description.length, t.id).toBeGreaterThan(10);
      expect(t.sample.length, t.id).toBeGreaterThan(2);
      expect(t.accents.length, t.id).toBeGreaterThanOrEqual(3);
      expect(t.collections.length, t.id).toBeGreaterThan(0);
    }
  });

  it('templates are structurally distinct', () => {
    const sig = (layers: Layer[]) =>
      layers
        .filter((l) => l.id !== LOGO_ID)
        .map((l) => (l.type === 'pattern' ? `p:${l.kind}` : l.type))
        .join('|');
    const seen = new Map<string, string>();
    for (const t of allTemplates()) {
      const s = sig(composeScene(doc(t.id, 'How QR Codes Actually Work')).layers);
      expect(seen.get(s), `${t.id} duplicates ${seen.get(s)}`).toBeUndefined();
      seen.set(s, t.id);
    }
  });
});

describe('generation across templates, formats, variants and titles', () => {
  for (const t of allTemplates()) {
    it(`${t.id}: always one protected, top-most, valid logo and the exact title`, () => {
      for (const f of ALL_FORMATS) {
        for (let v = 0; v <= 4; v++) {
          const d = doc(t.id, 'Why Bugs Are Called Bugs', f, v, 'A short history of the moth in the machine');
          const scene = composeScene(d);
          const logos = scene.layers.filter((l) => l.type === 'logo');
          expect(logos.length).toBe(1);
          expect(scene.layers[scene.layers.length - 1].id).toBe(LOGO_ID);
          expect(errors(d), `${t.id} ${f.id} v${v}`).toEqual([]);
          const title = scene.layers.find((l) => l.role === 'title') as TextLayer | undefined;
          expect(title, `${t.id} has a title layer`).toBeDefined();
          expect(title!.text).toBe('Why Bugs Are Called Bugs');
          for (const l of scene.layers) {
            expect(Number.isFinite(l.x) && Number.isFinite(l.y) && Number.isFinite(l.w) && Number.isFinite(l.h), `${t.id} ${l.id}`).toBe(true);
          }
        }
      }
    });

    it(`${t.id}: QA titles fit without overflow in every standard format`, () => {
      for (const f of FORMATS) {
        for (const title of TITLES) {
          const d = doc(t.id, title, f);
          expect(fitWarnings(d).map((i) => i.message), `${t.id} ${f.id} "${title}"`).toEqual([]);
          expect(errors(d)).toEqual([]);
        }
      }
    });
  }

  it('is deterministic for the same input', () => {
    for (const t of allTemplates()) {
      const a = composeScene(doc(t.id, 'The Future Is Built'));
      const b = composeScene(doc(t.id, 'The Future Is Built'));
      expect(a).toEqual(b);
    }
  });

  it('variations differ from the base composition', () => {
    for (const t of allTemplates()) {
      const base = JSON.stringify(composeScene(doc(t.id, 'How QR Codes Actually Work', FORMATS[0], 0)).layers);
      for (let v = 1; v <= 4; v++) {
        const other = JSON.stringify(composeScene(doc(t.id, 'How QR Codes Actually Work', FORMATS[0], v)).layers);
        expect(other, `${t.id} v${v}`).not.toBe(base);
      }
    }
  });

  it('falls back to the default template for unknown ids', () => {
    expect(getTemplate('nope').id).toBe(allTemplates()[0].id);
  });
});
