#!/usr/bin/env node
/**
 * Render a QA contact sheet with Playwright and save a PNG + JSON report.
 * Requires the dev server (npm run dev) — pass its URL with --url (default http://localhost:5173).
 *
 *   node scripts/contact-sheet.mjs --category Technology --formats yt,ig-square,story --out out/qa/tech.png
 *   node scripts/contact-sheet.mjs --ids cyber-grid,code-editor --titles "How Binary Works|What Is Encryption?"
 */
import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, a, i, arr) => (a.startsWith('--') ? [...acc, [a.slice(2), arr[i + 1]]] : acc), []),
);
const base = args.url ?? 'http://localhost:5173';
const params = new URLSearchParams();
for (const k of ['category', 'ids', 'formats', 'titles', 'variants', 'w', 'subtitle']) if (args[k]) params.set(k, args[k]);
const out = args.out ?? 'out/qa/contact-sheet.png';

const browser = await chromium.launch({ channel: process.env.PW_CHANNEL ?? 'chrome' });
const page = await browser.newPage({ viewport: { width: Number(args.vw ?? 1600), height: 900 }, deviceScaleFactor: 1 });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
await page.goto(`${base}/qa.html?${params}`);
await page.waitForFunction(() => window.__QA__?.done, null, { timeout: 120000 });
const qa = await page.evaluate(() => window.__QA__);
mkdirSync(dirname(out), { recursive: true });
await page.screenshot({ path: out, fullPage: true });
writeFileSync(out.replace(/\.png$/, '.json'), JSON.stringify({ ...qa, errors }, null, 2));
await browser.close();
const flagged = (qa.report ?? []).filter((r) => r.issues.length);
console.log(`templates: ${qa.count}, renders: ${qa.report?.length ?? 0}, flagged: ${flagged.length}, page errors: ${errors.length}`);
for (const f of flagged) console.log(`  ${f.id} [${f.format} v${f.variant}] "${f.title}": ${f.issues.join(', ')}`);
if (qa.error) console.log('QA error:', qa.error);
for (const e of errors) console.log('  page error:', e);
console.log(`saved ${out}`);
