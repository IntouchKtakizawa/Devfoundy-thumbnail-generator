import type { Download, Page } from '@playwright/test';
import { readFileSync } from 'node:fs';

export async function generate(page: Page, title: string) {
  await page.goto('/#/create');
  await page.getByTestId('gen-title').fill(title);
  await page.getByTestId('generate').click();
  await page.getByTestId('properties').waitFor();
}

export async function downloadBytes(d: Download): Promise<Buffer> {
  const p = await d.path();
  return readFileSync(p!);
}

/** Decode an image in the page and count brand-orange (#fb633e-ish) pixels inside a region (fractions of w/h). */
export async function orangePixels(page: Page, bytes: Buffer, mime: string, region: [number, number, number, number]) {
  return page.evaluate(
    async ({ b64, mime, region }) => {
      const blob = await (await fetch(`data:${mime};base64,${b64}`)).blob();
      const bmp = await createImageBitmap(blob);
      const c = new OffscreenCanvas(bmp.width, bmp.height);
      const g = c.getContext('2d')!;
      g.drawImage(bmp, 0, 0);
      const [x0, y0, x1, y1] = region;
      const x = Math.floor(x0 * bmp.width), y = Math.floor(y0 * bmp.height);
      const w = Math.floor((x1 - x0) * bmp.width), h = Math.floor((y1 - y0) * bmp.height);
      const d = g.getImageData(x, y, w, h).data;
      let n = 0;
      for (let i = 0; i < d.length; i += 4) if (Math.abs(d[i] - 251) < 24 && Math.abs(d[i + 1] - 99) < 30 && Math.abs(d[i + 2] - 62) < 30) n++;
      return { n, w: bmp.width, h: bmp.height };
    },
    { b64: bytes.toString('base64'), mime, region },
  );
}
