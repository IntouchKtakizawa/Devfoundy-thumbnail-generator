/** Branding + layout validation. Errors block export; warnings are shown to the user. */
import { C } from '../brand/tokens';
import type { LogoLayer, Scene, TextLayer } from '../core/types';
import { parseHex, safeArea } from '../core/util';
import { imageStatus, logoSrc } from '../render/assets';
import { textLayout } from '../render/draw';
import { intersects, type Box } from './title';

export interface Issue {
  level: 'error' | 'warning';
  code: string;
  message: string;
  layerId?: string;
}

export function textBounds(l: TextLayer): Box {
  const lay = textLayout(l);
  const x = l.align === 'left' ? l.x : l.align === 'right' ? l.x + l.w - lay.width : l.x + (l.w - lay.width) / 2;
  const y = l.valign === 'top' ? l.y : l.valign === 'bottom' ? l.y + l.h - lay.height : l.y + (l.h - lay.height) / 2;
  return { x, y, w: lay.width, h: lay.height };
}

/** Structural checks on the scene (no pixels). */
export function validateScene(scene: Scene, opts: { checkAssets?: boolean } = {}): Issue[] {
  const issues: Issue[] = [];
  const logos = scene.layers.filter((l): l is LogoLayer => l.type === 'logo');
  if (logos.length === 0) {
    issues.push({ level: 'error', code: 'LOGO_MISSING', message: 'The DevFoundy logo layer is missing.' });
    return issues;
  }
  if (logos.length > 1) issues.push({ level: 'error', code: 'LOGO_DUPLICATE', message: 'More than one logo layer found.' });
  const logo = logos[0];
  if (!logo.visible) issues.push({ level: 'error', code: 'LOGO_HIDDEN', message: 'The DevFoundy logo is hidden.', layerId: logo.id });
  if (logo.opacity < 1) issues.push({ level: 'error', code: 'LOGO_TRANSPARENT', message: 'The DevFoundy logo is not fully opaque.', layerId: logo.id });
  if (logo.x < -0.5 || logo.y < -0.5 || logo.x + logo.w > scene.w + 0.5 || logo.y + logo.h > scene.h + 0.5)
    issues.push({ level: 'error', code: 'LOGO_OUT_OF_BOUNDS', message: 'The DevFoundy logo extends outside the canvas.', layerId: logo.id });
  if (scene.layers[scene.layers.length - 1] !== logo)
    issues.push({ level: 'error', code: 'LOGO_OBSCURED', message: 'The DevFoundy logo is not the top-most layer.', layerId: logo.id });
  if (logo.w < Math.min(scene.w, scene.h) * 0.03)
    issues.push({ level: 'error', code: 'LOGO_TOO_SMALL', message: 'The DevFoundy logo is below the minimum size.', layerId: logo.id });
  if (opts.checkAssets) {
    const st = imageStatus(logoSrc());
    if (st !== 'ok')
      issues.push({
        level: 'error',
        code: 'LOGO_NOT_LOADED',
        message: st === 'error' ? 'The official DevFoundy logo file failed to load. Export is blocked.' : 'The DevFoundy logo is still loading.',
        layerId: logo.id,
      });
  }

  const safe = safeArea(scene.w, scene.h);
  for (const l of scene.layers) {
    if (l.type !== 'text' || !l.visible || !l.text.trim()) continue;
    let b: Box;
    try {
      b = textBounds(l);
    } catch {
      continue;
    }
    const lay = textLayout(l);
    if (lay.overflow) issues.push({ level: 'warning', code: 'TEXT_OVERFLOW', message: `“${l.name}” does not fit its box at the minimum size.`, layerId: l.id });
    if (!l.rotation && (b.x < -1 || b.y < -1 || b.x + b.w > scene.w + 1 || b.y + b.h > scene.h + 1))
      issues.push({ level: 'warning', code: 'TEXT_OFF_CANVAS', message: `“${l.name}” extends beyond the canvas.`, layerId: l.id });
    else if (
      l.role === 'title' &&
      !l.rotation &&
      (b.x < safe.left * 0.5 || b.y < safe.top * 0.5 || b.x + b.w > scene.w - safe.right * 0.5 || b.y + b.h > scene.h - safe.bottom * 0.5)
    )
      issues.push({ level: 'warning', code: 'TEXT_UNSAFE', message: `“${l.name}” sits outside the safe margins.`, layerId: l.id });
    if ((l.role === 'title' || l.role === 'subtitle') && intersects(b, logo, 2))
      issues.push({ level: 'warning', code: 'TEXT_LOGO_COLLISION', message: `“${l.name}” overlaps the logo.`, layerId: l.id });
  }
  return issues;
}

/**
 * Pixel verification on the final export canvas: the brand orange of the mark tile must be present inside the
 * logo's box. Catches any path where the logo silently failed to draw.
 */
export function verifyLogoPixels(canvas: HTMLCanvasElement, scene: Scene): Issue | null {
  const logo = scene.layers.find((l): l is LogoLayer => l.type === 'logo');
  if (!logo) return { level: 'error', code: 'LOGO_MISSING', message: 'The DevFoundy logo layer is missing.' };
  const sx = canvas.width / scene.w;
  const sy = canvas.height / scene.h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return { level: 'error', code: 'CANVAS', message: 'Could not read the export canvas.' };
  const x = Math.max(0, Math.floor(logo.x * sx));
  const y = Math.max(0, Math.floor(logo.y * sy));
  const w = Math.max(1, Math.min(canvas.width - x, Math.ceil(logo.w * sx)));
  const h = Math.max(1, Math.min(canvas.height - y, Math.ceil(logo.h * sy)));
  const data = ctx.getImageData(x, y, w, h).data;
  const [R, G, B] = parseHex(C.orange);
  let hits = 0;
  for (let i = 0; i < data.length; i += 4) {
    if (Math.abs(data[i] - R) < 22 && Math.abs(data[i + 1] - G) < 22 && Math.abs(data[i + 2] - B) < 22) hits++;
  }
  // The mark tile (minus its bars) covers well over 5% of the lockup box.
  const ratio = hits / (w * h);
  if (ratio < 0.03)
    return { level: 'error', code: 'LOGO_NOT_RENDERED', message: 'The DevFoundy logo did not render into the export. Export blocked.' };
  return null;
}
