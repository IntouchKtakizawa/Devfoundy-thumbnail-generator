/**
 * QA contact sheet (dev only, /qa.html). Renders templates x titles x formats through the real pipeline and
 * reports validation issues, so layouts can be inspected by eye and by the Playwright QA script.
 *   /qa.html?category=Technology&formats=yt,ig-square,story&titles=A|B|C&variants=0
 */
import '../index.css';
import { FORMATS } from '../core/util';
import type { FormatId } from '../core/types';
import { composeScene } from '../engine/compose';
import { validateScene } from '../engine/validate';
import { clearLayoutCache } from '../engine/title';
import { ensureFonts, ensureLogo } from '../render/assets';
import { drawScene, renderToCanvas } from '../render/draw';
import { resetMeasureCache } from '../render/measure';
import { makeDoc } from '../store/studio';
import { allTemplates } from '../templates/registry';

const q = new URLSearchParams(location.search);
const cat = q.get('category');
const ids = q.get('ids')?.split(',');
const formats = (q.get('formats') ?? 'yt').split(',') as FormatId[];
const titles = q.get('titles')?.split('|') ?? [];
const variants = (q.get('variants') ?? '0').split(',').map(Number);
const width = Number(q.get('w') ?? 360);
const subtitle = q.get('subtitle') ?? '';

async function main() {
  await ensureFonts();
  resetMeasureCache();
  clearLayoutCache();
  await ensureLogo();
  const root = document.getElementById('qa')!;
  const defs = allTemplates().filter((t) => (!cat || t.category === cat) && (!ids || ids.includes(t.id)));
  const report: { id: string; title: string; format: string; variant: number; issues: string[] }[] = [];
  for (const def of defs) {
    const row = document.createElement('section');
    row.style.cssText = 'padding:12px 16px;border-bottom:1px solid #24222a';
    row.innerHTML = `<div style="margin-bottom:8px;font-weight:600">${def.name} <span style="opacity:.5">· ${def.id} · ${def.category}</span></div>`;
    const grid = document.createElement('div');
    grid.style.cssText = 'display:flex;flex-wrap:wrap;gap:10px;align-items:flex-start';
    row.appendChild(grid);
    root.appendChild(row);
    const list = titles.length ? titles : [def.sample];
    for (const title of list)
      for (const fid of formats)
        for (const variant of variants) {
          const format = FORMATS.find((f) => f.id === fid) ?? FORMATS[0];
          const doc = makeDoc({ templateId: def.id, title, subtitle: subtitle || (titles.length ? '' : def.sampleSubtitle ?? ''), format, seed: 7, variant });
          const scene = composeScene(doc, { draw: drawScene });
          const issues = validateScene(scene, { checkAssets: true });
          const w = format.w >= format.h ? width : Math.round((width * format.w) / format.h * 0.9);
          const c = renderToCanvas(scene, (w / scene.w) * 2);
          c.style.width = `${w}px`;
          const fig = document.createElement('figure');
          fig.style.cssText = 'margin:0';
          fig.appendChild(c);
          const cap = document.createElement('figcaption');
          cap.style.cssText = `max-width:${w}px;font-size:10px;opacity:.75;padding-top:3px`;
          cap.textContent = `${fid} v${variant}${issues.length ? ' · ' + issues.map((i) => i.code).join(',') : ''}`;
          if (issues.some((i) => i.level === 'error')) cap.style.color = '#ff6b6b';
          else if (issues.length) cap.style.color = '#ffb482';
          fig.appendChild(cap);
          grid.appendChild(fig);
          report.push({ id: def.id, title, format: fid, variant, issues: issues.map((i) => `${i.level}:${i.code}`) });
        }
  }
  (window as unknown as { __QA__: unknown }).__QA__ = { done: true, report, count: defs.length };
  document.title = 'QA ready';
}

main().catch((e) => {
  document.body.textContent = String(e);
  (window as unknown as { __QA__: unknown }).__QA__ = { done: true, error: String(e) };
});
