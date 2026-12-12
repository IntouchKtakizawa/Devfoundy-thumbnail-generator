import { beforeEach, describe, expect, it } from 'vitest';
import { FORMATS } from '../../src/core/util';
import { composeScene } from '../../src/engine/compose';
import { LOGO_ID } from '../../src/engine/logo';
import { projects, kv, history } from '../../src/lib/db';
import { useStudio } from '../../src/store/studio';
import { rect } from '../../src/core/kit';

const S = () => useStudio.getState();

beforeEach(() => {
  useStudio.setState({ doc: null, past: [], future: [], toasts: [], lastCoalesce: null, settings: { ...S().settings, autosave: false } });
  S().newDoc({ templateId: 'the-future-is-built', title: 'Why Bugs Are Called Bugs', seed: 42 });
});

describe('editor store', () => {
  it('undo / redo restore exact documents', () => {
    const d0 = S().doc!;
    S().setSource({ title: 'How QR Codes Actually Work' });
    S().setSource({ subtitle: 'Explained' });
    expect(S().doc!.source.subtitle).toBe('Explained');
    S().undo();
    expect(S().doc!.source.subtitle).toBe('');
    S().undo();
    expect(S().doc!.source.title).toBe(d0.source.title);
    S().redo();
    S().redo();
    expect(S().doc!.source.title).toBe('How QR Codes Actually Work');
    expect(S().doc!.source.subtitle).toBe('Explained');
  });

  it('coalesces rapid typing into one undo step', () => {
    S().setSource({ title: 'W' }, 'title');
    S().setSource({ title: 'Wh' }, 'title');
    S().setSource({ title: 'Why' }, 'title');
    S().undo();
    expect(S().doc!.source.title).toBe('Why Bugs Are Called Bugs');
  });

  it('a new edit clears the redo stack', () => {
    S().setSource({ title: 'A' });
    S().undo();
    S().setSource({ title: 'B' });
    S().redo();
    expect(S().doc!.source.title).toBe('B');
  });

  it('refuses to delete the logo and reports why', () => {
    expect(S().deleteLayer(LOGO_ID)).toBe(false);
    expect(S().toasts.at(-1)?.kind).toBe('error');
    expect(composeScene(S().doc!).layers.some((l) => l.id === LOGO_ID)).toBe(true);
  });

  it('deletes, duplicates and restores template layers via undo', () => {
    const ids = composeScene(S().doc!).layers.map((l) => l.id);
    const victim = ids.find((i) => i !== LOGO_ID && i !== 'title')!;
    expect(S().deleteLayer(victim)).toBe(true);
    expect(composeScene(S().doc!).layers.some((l) => l.id === victim)).toBe(false);
    S().undo();
    expect(composeScene(S().doc!).layers.some((l) => l.id === victim)).toBe(true);
    S().duplicateLayer('title');
    expect(S().doc!.userLayers.length).toBe(1);
  });

  it('switching aspect ratio recomposes and keeps the logo inside the canvas', () => {
    S().addLayer(rect('box', { x: 640, y: 360, w: 100, h: 100 }, '#fb633e', { origin: 'user' }));
    for (const f of FORMATS) {
      S().setFormat(f);
      const scene = composeScene(S().doc!);
      const logo = scene.layers.at(-1)!;
      expect(logo.id).toBe(LOGO_ID);
      expect(logo.x + logo.w).toBeLessThanOrEqual(f.w);
      expect(logo.y + logo.h).toBeLessThanOrEqual(f.h);
      const box = S().doc!.userLayers[0];
      expect(box.x + box.w).toBeLessThanOrEqual(f.w + 1);
    }
  });

  it('changing template keeps title and user layers but clears template overrides', () => {
    S().addLayer(rect('box', { x: 10, y: 10, w: 50, h: 50 }, '#fb633e', { origin: 'user' }));
    S().updateLayer('title', { color: '#ff0000' });
    S().setTemplate('documentary');
    expect(S().doc!.source.templateId).toBe('documentary');
    expect(S().doc!.source.title).toBe('Why Bugs Are Called Bugs');
    expect(S().doc!.userLayers.length).toBe(1);
    expect(S().doc!.overrides).toEqual({});
  });

  it('editing the title layer text writes through to the source (regenerate keeps it)', () => {
    S().updateLayer('title', { text: 'Edited Title' });
    expect(S().doc!.source.title).toBe('Edited Title');
    S().setSource({ variant: 3 });
    const title = composeScene(S().doc!).layers.find((l) => l.id === 'title');
    expect(title && 'text' in title && title.text).toBe('Edited Title');
  });
});

describe('persistence (IndexedDB)', () => {
  it('saves, lists, reopens and deletes projects', async () => {
    const d = S().doc!;
    await projects.put({ ...d, thumbnail: undefined });
    const list = await projects.list();
    expect(list.some((p) => p.id === d.id)).toBe(true);
    const back = await projects.get(d.id);
    expect(back?.source.title).toBe(d.source.title);
    await projects.remove(d.id);
    expect(await projects.get(d.id)).toBeUndefined();
  });

  it('stores settings and export history', async () => {
    await kv.set('settings', { theme: 'light' });
    expect(await kv.get('settings', null)).toEqual({ theme: 'light' });
    await history.add({ filename: 'devfoundy-x-1280x720.png', format: 'png', width: 1280, height: 720, bytes: 1000, createdAt: Date.now(), templateId: 'the-future-is-built', title: 'x', thumbnail: '' });
    const h = await history.list();
    expect(h[0].filename).toBe('devfoundy-x-1280x720.png');
  });
});
