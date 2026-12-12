/** Export pipeline: fonts + assets ready -> validate -> render offscreen at full resolution -> verify logo pixels -> encode. */
import { strToU8, zipSync } from 'fflate';
import type { ProjectDoc, Scene } from '../core/types';
import { exportFilename } from '../core/util';
import { validateScene, verifyLogoPixels, type Issue } from '../engine/validate';
import { ensureFonts, ensureLogo, loadImage } from '../render/assets';
import { renderToCanvas } from '../render/draw';
import { resetMeasureCache } from '../render/measure';
import { clearLayoutCache } from '../engine/title';

export type ImageFormat = 'png' | 'jpeg' | 'webp';
export const YT_LIMIT = 2 * 1024 * 1024;

export interface ExportOptions {
  format: ImageFormat;
  quality: number; // 0..1 (jpeg/webp)
  scale: number; // resolution multiplier
  youtubeSafe: boolean;
}

export interface ExportResult {
  blob: Blob;
  filename: string;
  width: number;
  height: number;
  bytes: number;
  quality: number;
  notes: string[];
}

export class ExportBlockedError extends Error {
  issues: Issue[];
  constructor(issues: Issue[]) {
    super(issues.map((i) => i.message).join(' '));
    this.name = 'ExportBlockedError';
    this.issues = issues;
  }
}

let fontsSettled = false;
/** Wait for fonts and every image referenced by the scene. Throws ExportBlockedError if the logo cannot load. */
export async function prepareAssets(scene: Scene) {
  await ensureFonts();
  if (!fontsSettled) {
    fontsSettled = true;
    resetMeasureCache();
    clearLayoutCache();
  }
  try {
    await ensureLogo();
  } catch {
    throw new ExportBlockedError([
      { level: 'error', code: 'LOGO_NOT_LOADED', message: 'The official DevFoundy logo failed to load, so the export was blocked rather than producing an unbranded thumbnail. Check your connection and retry.' },
    ]);
  }
  await Promise.all(
    scene.layers.filter((l) => l.type === 'image').map((l) => loadImage((l as { src: string }).src).catch(() => undefined)),
  );
}

function toBlob(canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Encoding failed'))), type, quality),
  );
}

/** Render a validated canvas (shared by single, bulk and batch export). */
export async function renderValidated(scene: Scene, scale: number): Promise<HTMLCanvasElement> {
  await prepareAssets(scene);
  const errors = validateScene(scene, { checkAssets: true }).filter((i) => i.level === 'error');
  if (errors.length) throw new ExportBlockedError(errors);
  const canvas = renderToCanvas(scene, scale);
  const pixelIssue = verifyLogoPixels(canvas, scene);
  if (pixelIssue) throw new ExportBlockedError([pixelIssue]);
  return canvas;
}

export async function encodeCanvas(canvas: HTMLCanvasElement, opts: ExportOptions): Promise<{ blob: Blob; quality: number; notes: string[] }> {
  const notes: string[] = [];
  let out = canvas;
  if (opts.format === 'jpeg') {
    // JPEG has no alpha: flatten onto the night stage colour so transparent areas match the editor.
    const flat = document.createElement('canvas');
    flat.width = canvas.width;
    flat.height = canvas.height;
    const fctx = flat.getContext('2d')!;
    fctx.fillStyle = '#0d0c11';
    fctx.fillRect(0, 0, flat.width, flat.height);
    fctx.drawImage(canvas, 0, 0);
    out = flat;
  }
  const type = `image/${opts.format}`;
  let q = opts.quality;
  let blob = await toBlob(out, type, opts.format === 'png' ? undefined : q);
  if (opts.youtubeSafe && blob.size > YT_LIMIT) {
    if (opts.format === 'png') {
      notes.push('PNG is over YouTube’s 2 MB thumbnail limit. Choose JPEG for an automatically compressed file.');
    } else {
      while (blob.size > YT_LIMIT && q > 0.4) {
        q = Math.round((q - 0.06) * 100) / 100;
        blob = await toBlob(out, type, q);
      }
      notes.push(`Quality reduced to ${Math.round(q * 100)}% to stay under YouTube’s 2 MB limit.`);
    }
  }
  return { blob, quality: q, notes };
}

export async function exportScene(scene: Scene, title: string, opts: ExportOptions, suffix = ''): Promise<ExportResult> {
  const canvas = await renderValidated(scene, opts.scale);
  const { blob, quality, notes } = await encodeCanvas(canvas, opts);
  const ext = opts.format === 'jpeg' ? 'jpg' : opts.format;
  const res = {
    blob,
    filename: exportFilename(title, canvas.width, canvas.height, ext, suffix),
    width: canvas.width,
    height: canvas.height,
    bytes: blob.size,
    quality,
    notes,
  };
  canvas.width = canvas.height = 0; // release memory early
  return res;
}

export function projectToJson(doc: ProjectDoc): Blob {
  const payload = { kind: 'devfoundy-thumbnail-project', version: 1, exportedAt: new Date().toISOString(), project: { ...doc, thumbnail: undefined } };
  return new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
}

export async function zipFiles(files: { name: string; blob: Blob }[]): Promise<Blob> {
  const entries: Record<string, Uint8Array> = {};
  const used = new Set<string>();
  for (const f of files) {
    let name = f.name;
    let i = 2;
    while (used.has(name)) name = f.name.replace(/(\.[a-z]+)$/, `-${i++}$1`);
    used.add(name);
    entries[name] = new Uint8Array(await f.blob.arrayBuffer());
  }
  entries['README.txt'] = strToU8(`DevFoundy Thumbnail Studio export\n${files.length} file(s), generated ${new Date().toISOString()}\nEvery image passed branding validation before export.\n`);
  const zipped = zipSync(entries, { level: 0 });
  return new Blob([zipped as BlobPart], { type: 'application/zip' });
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

/** Small JPEG data URL for project cards and export history. */
export function thumbnailDataUrl(canvas: HTMLCanvasElement, maxW = 320): string {
  const s = Math.min(1, maxW / canvas.width);
  const c = document.createElement('canvas');
  c.width = Math.round(canvas.width * s);
  c.height = Math.round(canvas.height * s);
  c.getContext('2d')!.drawImage(canvas, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.8);
}
