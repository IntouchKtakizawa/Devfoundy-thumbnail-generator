import { describe, expect, it } from 'vitest';
import { FORMATS } from '../../src/core/util';
import { BATCH_LIMIT, parseTitles, planBatch } from '../../src/engine/batch';
import { composeScene } from '../../src/engine/compose';
import { validateScene } from '../../src/engine/validate';
import { parseProjectFile } from '../../src/ui/views/Projects';
import { templatesIn } from '../../src/templates/registry';
import { makeDoc } from '../../src/store/studio';

describe('batch generation', () => {
  it('parses pasted titles: trims, collapses whitespace, drops blanks, caps the count', () => {
    expect(parseTitles('  A   b \n\n\r\nC\n')).toEqual(['A b', 'C']);
    const many = Array.from({ length: 150 }, (_, i) => `Title ${i}`).join('\n');
    expect(parseTitles(many).length).toBe(BATCH_LIMIT);
  });

  it('plans one valid, logo-bearing document per title', () => {
    const titles = ['Why Bugs Are Called Bugs', 'How QR Codes Actually Work', 'TCP vs. UDP'];
    const docs = planBatch(titles, { mode: 'template', templateId: 'the-future-is-built', format: FORMATS[0] });
    expect(docs.map((d) => d.source.title)).toEqual(titles);
    for (const d of docs) expect(validateScene(composeScene(d)).filter((i) => i.level === 'error')).toEqual([]);
  });

  it('rotates through a collection and is deterministic per title', () => {
    const titles = Array.from({ length: 6 }, (_, i) => `Topic ${i}`);
    const a = planBatch(titles, { mode: 'collection', collection: 'devfoundy', format: FORMATS[2] });
    const b = planBatch(titles, { mode: 'collection', collection: 'devfoundy', format: FORMATS[2] });
    const pool = templatesIn({ collection: 'devfoundy' }).map((t) => t.id);
    expect(new Set(a.map((d) => d.source.templateId)).size).toBe(Math.min(6, pool.length));
    expect(a.map((d) => d.source.seed)).toEqual(b.map((d) => d.source.seed));
  });
});

describe('project import', () => {
  it('round-trips an exported project with a fresh id', () => {
    const d = makeDoc({ templateId: 'documentary', title: 'Imported' });
    const back = parseProjectFile(JSON.stringify({ kind: 'devfoundy-thumbnail-project', project: d }));
    expect(back.source.title).toBe('Imported');
    expect(back.id).not.toBe(d.id);
  });

  it('rejects files that are not projects', () => {
    expect(() => parseProjectFile('not json')).toThrow();
    expect(() => parseProjectFile('{"hello":1}')).toThrow();
  });

  it('strips smuggled logo layers and repairs unknown templates', () => {
    const d = makeDoc({ title: 'x' });
    const bad = { ...d, source: { ...d.source, templateId: 'deleted-template' }, userLayers: [{ id: 'l', type: 'logo' }] };
    const back = parseProjectFile(JSON.stringify(bad));
    expect(back.userLayers).toEqual([]);
    expect(back.source.templateId).toBe('the-future-is-built');
  });
});
