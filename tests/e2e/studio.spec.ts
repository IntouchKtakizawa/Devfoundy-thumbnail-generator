import { expect, test } from '@playwright/test';
import { unzipSync } from 'fflate';
import { downloadBytes, generate, orangePixels } from './helpers';

test.beforeEach(async ({ page }) => {
  page.on('pageerror', (e) => {
    throw e;
  });
});

test('generate → editor shows keywords, layers and five variations', async ({ page }) => {
  await generate(page, 'Why Bugs Are Called Bugs');
  await expect(page.getByTestId('keyword-chips')).toContainText('Bugs');
  await expect(page.getByTestId('layer-df-logo')).toBeVisible();
  for (let v = 0; v < 5; v++) await expect(page.getByTestId(`variation-${v}`)).toBeVisible();
  await page.getByTestId('variation-2').click();
  await page.getByTestId('regenerate').click();
  await expect(page.getByTestId('title-input')).toHaveValue('Why Bugs Are Called Bugs');
});

test('editing title supports undo and redo', async ({ page }) => {
  await generate(page, 'How QR Codes Actually Work');
  await page.getByTestId('title-input').fill('How Barcodes Work');
  await page.waitForTimeout(400);
  await page.getByTestId('undo').click();
  await expect(page.getByTestId('title-input')).toHaveValue('How QR Codes Actually Work');
  await page.getByTestId('redo').click();
  await expect(page.getByTestId('title-input')).toHaveValue('How Barcodes Work');
});

test('the logo cannot be deleted or hidden', async ({ page }) => {
  await generate(page, 'Protected Logo');
  await page.getByTestId('layer-df-logo').click();
  await page.keyboard.press('Delete');
  await expect(page.getByTestId('layer-df-logo')).toBeVisible();
  await expect(page.getByTestId('layer-df-logo').getByRole('button', { name: 'Hide layer' })).toHaveCount(0);
});

test('PNG export downloads with the spec filename and contains the logo', async ({ page }) => {
  await generate(page, 'Why Bugs Are Called Bugs');
  await page.getByTestId('open-export').click();
  await expect(page.getByText('Branding validated')).toBeVisible({ timeout: 15_000 });
  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByTestId('export-download').click()]);
  expect(dl.suggestedFilename()).toBe('devfoundy-why-bugs-are-called-bugs-1280x720.png');
  const bytes = await downloadBytes(dl);
  expect(bytes.subarray(1, 4).toString()).toBe('PNG');
  // default logo corner for this template is checked across all four corners: at least one has the orange mark
  const corners: [number, number, number, number][] = [[0, 0, 0.3, 0.25], [0.7, 0, 1, 0.25], [0, 0.75, 0.3, 1], [0.7, 0.75, 1, 1]];
  const counts = [];
  for (const r of corners) counts.push((await orangePixels(page, bytes, 'image/png', r)).n);
  expect(Math.max(...counts)).toBeGreaterThan(150);
  await page.goto('/#/history');
  await expect(page.getByTestId('history-table')).toContainText('devfoundy-why-bugs-are-called-bugs-1280x720.png');
});

test('export is blocked when the official logo fails to load', async ({ page }) => {
  await page.addInitScript(() => {
    (window as unknown as { __DF_LOGO_SRC__: string }).__DF_LOGO_SRC__ = '/brand/does-not-exist.svg';
  });
  await generate(page, 'Missing Logo');
  await page.getByTestId('open-export').click();
  await expect(page.getByTestId('export-download')).toBeDisabled({ timeout: 15_000 });
  await expect(page.getByRole('dialog')).toContainText(/logo/i);
});

test('aspect switching recomposes for every format', async ({ page }) => {
  await generate(page, 'How QR Codes Actually Work');
  for (const id of ['yt-hd', 'ig-square', 'ig-portrait', 'story', 'yt']) {
    await page.getByLabel('Format', { exact: true }).selectOption(id);
    await expect(page.getByLabel('Format', { exact: true })).toHaveValue(id);
    await expect(page.getByTestId('layer-df-logo')).toBeVisible();
  }
  await page.getByLabel('Format', { exact: true }).selectOption('story');
  await page.getByTestId('open-export').click();
  await expect(page.getByText('Branding validated')).toBeVisible({ timeout: 15_000 });
});

test('projects persist across reload', async ({ page }) => {
  await generate(page, 'Persistence Check 42');
  await expect(page.getByTestId('save-status')).toHaveText('Saved', { timeout: 10_000 });
  await page.reload();
  await page.goto('/#/projects');
  await expect(page.getByTestId('project-grid')).toContainText('Persistence Check 42');
});

test('batch generation validates and exports a ZIP', async ({ page }) => {
  await page.goto('/#/batch');
  await page.getByTestId('batch-titles').fill('Why Bugs Are Called Bugs\nHow QR Codes Actually Work\nTCP vs. UDP: Which One?');
  await page.getByTestId('batch-generate').click();
  await expect(page.getByTestId('batch-valid')).toHaveCount(3, { timeout: 20_000 });
  const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 60_000 }), page.getByTestId('batch-export-all').click()]);
  expect(dl.suggestedFilename()).toMatch(/\.zip$/);
  const files = Object.keys(unzipSync(new Uint8Array(await downloadBytes(dl))));
  expect(files.filter((f) => /\.(png|jpe?g|webp)$/.test(f)).length).toBe(3);
});
