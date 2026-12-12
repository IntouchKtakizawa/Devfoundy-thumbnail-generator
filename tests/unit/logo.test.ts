import { describe, expect, it } from 'vitest';
import type { LogoLayer, ProjectDoc } from '../../src/core/types';
import { FORMATS } from '../../src/core/util';
import { composeScene } from '../../src/engine/compose';
import { decideContrast, enforceLogo, guardLogoPatch, LOGO_ID, makeLogoLayer, nearestCorner } from '../../src/engine/logo';
import { validateScene } from '../../src/engine/validate';
import { makeDoc, ops } from '../../src/store/studio';
import { rect } from '../../src/core/kit';

const base = () => makeDoc({ templateId: 'the-future-is-built', title: 'Why Bugs Are Called Bugs', seed: 7 });
const logoOf = (d: ProjectDoc) => composeScene(d).layers.find((l) => l.id === LOGO_ID) as LogoLayer;
const ok = (r: { doc: ProjectDoc } | { error: string }) => {
  if ('error' in r) throw new Error(r.error);
  return r.doc;
};

describe('protected logo', () => {
  it('cannot be deleted, hidden, faded or recoloured', () => {
    expect('error' in ops.deleteLayer(base(), LOGO_ID)).toBe(true);
    expect('error' in ops.updateLayer(base(), LOGO_ID, { visible: false })).toBe(true);
    expect('error' in ops.updateLayer(base(), LOGO_ID, { opacity: 0.5 })).toBe(true);
    expect('error' in ops.updateLayer(base(), LOGO_ID, { textColor: '#ff00ff' })).toBe(true);
    expect('error' in ops.updateLayer(base(), LOGO_ID, { rotation: 30 })).toBe(true);
    expect(guardLogoPatch({ deleted: true }).ok).toBe(false);
  });

  it('snaps drags to the nearest approved corner and stays on canvas', () => {
    const d = ok(ops.updateLayer(base(), LOGO_ID, { x: 5000, y: 9000 }));
    expect(d.source.logoPosition).toBe('bottom-right');
    const l = logoOf(d);
    expect(l.x + l.w).toBeLessThanOrEqual(d.format.w);
    expect(l.y + l.h).toBeLessThanOrEqual(d.format.h);
    expect(nearestCorner(10, 10, 100, 40, 1280, 720)).toBe('top-left');
  });

  it('keeps aspect ratio when resized and clamps the size range', () => {
    const before = logoOf(base());
    const d = ok(ops.updateLayer(base(), LOGO_ID, { w: before.w * 1.3 }));
    const after = logoOf(d);
    expect(after.w / after.h).toBeCloseTo(before.w / before.h, 1);
    const huge = logoOf(ok(ops.updateLayer(base(), LOGO_ID, { sizeRatio: 5 })));
    expect(huge.w).toBeLessThanOrEqual(1280);
  });

  it('cannot be reordered below other layers', () => {
    const d = base();
    expect(ops.reorder(d, LOGO_ID, 'bottom')).toBe(d);
    const withTop = { ...d, order: [LOGO_ID, ...composeScene(d).layers.map((l) => l.id).filter((i) => i !== LOGO_ID)] };
    const scene = composeScene(withTop);
    expect(scene.layers[scene.layers.length - 1].id).toBe(LOGO_ID);
  });

  it('stays top-most above user layers added later', () => {
    const d = { ...base(), userLayers: [rect('cover', { x: 0, y: 0, w: 1280, h: 720 }, '#000000', { origin: 'user' })] };
    const scene = composeScene(d);
    expect(scene.layers[scene.layers.length - 1].id).toBe(LOGO_ID);
    expect(validateScene(scene).filter((i) => i.level === 'error')).toEqual([]);
  });

  it('ignores logo layers smuggled in as user layers', () => {
    const fake = makeLogoLayer(1280, 720, 'top-left', 'lockup');
    const d = { ...base(), userLayers: [{ ...fake, id: 'fake-logo', origin: 'user' as const }] };
    expect(composeScene(d).layers.filter((l) => l.type === 'logo').length).toBe(1);
  });

  it('enforceLogo repairs hidden, transparent and off-canvas logos', () => {
    const l = { ...makeLogoLayer(1280, 720, 'top-left', 'lockup'), visible: false, opacity: 0.2, x: -400, y: 2000 };
    const [fixed] = enforceLogo([l], 1280, 720) as LogoLayer[];
    expect(fixed.visible).toBe(true);
    expect(fixed.opacity).toBe(1);
    expect(fixed.x).toBeGreaterThanOrEqual(0);
    expect(fixed.y + fixed.h).toBeLessThanOrEqual(720);
  });

  it('validation blocks scenes with a missing, hidden or buried logo', () => {
    const scene = composeScene(base());
    const noLogo = { ...scene, layers: scene.layers.filter((l) => l.id !== LOGO_ID) };
    expect(validateScene(noLogo).map((i) => i.code)).toContain('LOGO_MISSING');
    const logo = scene.layers[scene.layers.length - 1];
    const hidden = { ...scene, layers: [...scene.layers.slice(0, -1), { ...logo, visible: false }] };
    expect(validateScene(hidden).map((i) => i.code)).toContain('LOGO_HIDDEN');
    const buried = { ...scene, layers: [logo, ...scene.layers.slice(0, -1)] };
    expect(validateScene(buried).map((i) => i.code)).toContain('LOGO_OBSCURED');
  });

  it('chooses a legible wordmark and plate from the sampled background', () => {
    const light = decideContrast({ avg: '#f7f2e4', lum: 0.88, lumStd: 0.02 }, 'lockup');
    expect(light.textColor.toLowerCase()).not.toBe('#f7f2e4');
    expect(light.plate).toBe(false);
    const dark = decideContrast({ avg: '#0d0c11', lum: 0.005, lumStd: 0.02 }, 'lockup');
    expect(dark.textColor.toLowerCase()).toBe('#f7f2e4');
    expect(dark.plate).toBe(false);
    // orange background: the orange tile would vanish, so a plate is required
    expect(decideContrast({ avg: '#fb633e', lum: 0.3, lumStd: 0.02 }, 'lockup').plate).toBe(true);
    // busy background
    expect(decideContrast({ avg: '#404040', lum: 0.05, lumStd: 0.3 }, 'lockup').plate).toBe(true);
  });

  it('is present in every format', () => {
    for (const f of FORMATS) {
      const d = makeDoc({ templateId: 'the-future-is-built', title: 'x', format: f });
      expect(logoOf(d)).toBeDefined();
    }
  });
});
