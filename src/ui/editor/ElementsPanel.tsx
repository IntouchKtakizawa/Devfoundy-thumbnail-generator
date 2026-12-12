import { Circle, ImagePlus, Minus, Square, Type, Wallpaper } from 'lucide-react';
import { useRef, useState } from 'react';
import { C } from '../../brand/tokens';
import { ellipse, image, line, pattern, rect, text } from '../../core/kit';
import type { Layer, Scene } from '../../core/types';
import { uid } from '../../core/util';
import { PATTERN_LIBRARY } from '../../render/patterns';
import { useStudio } from '../../store/studio';
import { ScenePreview } from '../components/ScenePreview';
import { SectionTitle } from '../components/primitives';

const MAX_UPLOAD = 2560;

/** Read an uploaded file into a data URL, downscaling very large images to keep projects light. */
export async function readImageFile(file: File): Promise<{ src: string; w: number; h: number }> {
  if (!file.type.startsWith('image/')) throw new Error('Please choose an image file (PNG, JPEG, WebP, SVG or GIF).');
  if (file.size > 25 * 1024 * 1024) throw new Error('Image is larger than 25 MB.');
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = () => rej(new Error('That image could not be decoded.'));
      i.src = url;
    });
    const s = Math.min(1, MAX_UPLOAD / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(img.naturalWidth * s));
    c.height = Math.max(1, Math.round(img.naturalHeight * s));
    c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
    const src = file.type === 'image/jpeg' ? c.toDataURL('image/jpeg', 0.9) : c.toDataURL('image/png');
    return { src, w: c.width, h: c.height };
  } finally {
    URL.revokeObjectURL(url);
  }
}

const previews = new Map<string, Scene>();
function elementPreview(p: (typeof PATTERN_LIBRARY)[number]): Scene {
  let sc = previews.get(p.kind);
  if (!sc) {
    const pw = p.aspect ? Math.min(140, 80 * p.aspect) : 160;
    const ph = p.aspect ? pw / p.aspect : 100;
    sc = {
      w: 160,
      h: 100,
      layers: [
        rect('b', { x: 0, y: 0, w: 160, h: 100 }, '#0d0c11', { role: 'background' }),
        pattern('p', p.aspect ? { x: (160 - pw) / 2, y: (100 - ph) / 2, w: pw, h: ph } : { x: 0, y: 0, w: 160, h: 100 }, p.kind, p.colors, 7, { ...p.params, cell: 16, step: 10, size: 10, r: 12, gap: 12 }),
      ],
    };
    previews.set(p.kind, sc);
  }
  return sc;
}

export function ElementsPanel({ scene }: { scene: Scene }) {
  const addLayer = useStudio((s) => s.addLayer);
  const toast = useStudio((s) => s.toast);
  const fileRef = useRef<HTMLInputElement>(null);
  const [asBackground, setAsBackground] = useState(false);
  const { w, h } = scene;
  const s = Math.min(w, h);
  const centre = (bw: number, bh: number) => ({ x: (w - bw) / 2, y: (h - bh) / 2, w: bw, h: bh });
  const add = (l: Layer) => addLayer({ ...l, origin: 'user' });

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      const img = await readImageFile(file);
      const id = uid('img');
      if (asBackground) {
        addLayer({ ...image(id, { x: 0, y: 0, w, h }, img.src, { name: 'Background image', fit: 'cover', tint: { color: C.night, alpha: 0.45 } }), origin: 'user' }, 'back');
      } else {
        const bw = s * 0.45;
        add(image(id, centre(bw, (bw * img.h) / img.w), img.src, { name: file.name.replace(/\.[a-z]+$/i, '').slice(0, 40) || 'Image', fit: 'contain' }));
      }
      toast('success', 'Image added');
    } catch (e) {
      toast('error', (e as Error).message);
    }
  };

  return (
    <div className="space-y-5">
      <section className="space-y-2">
        <SectionTitle>Basics</SectionTitle>
        <div className="grid grid-cols-4 gap-1.5">
          {[
            { icon: Type, label: 'Text', make: () => text(uid('text'), centre(s * 0.8, s * 0.14), 'Your text', { name: 'Text', maxSize: Math.round(s * 0.08), minSize: 16, align: 'center', valign: 'middle', role: 'label' }) },
            { icon: Square, label: 'Box', make: () => rect(uid('rect'), centre(s * 0.3, s * 0.18), C.orange, { name: 'Box', radius: s * 0.012 }) },
            { icon: Circle, label: 'Circle', make: () => ellipse(uid('ell'), centre(s * 0.22, s * 0.22), C.blueLight, { name: 'Circle' }) },
            { icon: Minus, label: 'Line', make: () => line(uid('line'), centre(s * 0.4, s * 0.02), [0, 0.5, 1, 0.5], C.orange, Math.max(3, s * 0.008), { name: 'Line' }) },
          ].map(({ icon: Icon, label, make }) => (
            <button key={label} onClick={() => add(make())} className="flex flex-col items-center gap-1 rounded-md border border-line bg-raised py-2.5 text-[11px] text-fg-muted hover:border-line-strong hover:text-fg">
              <Icon size={16} />
              {label}
            </button>
          ))}
        </div>
      </section>

      <section className="space-y-2">
        <SectionTitle>Upload</SectionTitle>
        <input ref={fileRef} type="file" accept="image/*" className="hidden" data-testid="upload-input" onChange={(e) => (void onFile(e.target.files?.[0]), (e.target.value = ''))} />
        <div className="grid grid-cols-2 gap-1.5">
          <button onClick={() => (setAsBackground(false), fileRef.current?.click())} className="flex items-center justify-center gap-1.5 rounded-md border border-line bg-raised py-2.5 text-[12px] text-fg-muted hover:border-line-strong hover:text-fg">
            <ImagePlus size={14} /> Image
          </button>
          <button onClick={() => (setAsBackground(true), fileRef.current?.click())} className="flex items-center justify-center gap-1.5 rounded-md border border-line bg-raised py-2.5 text-[12px] text-fg-muted hover:border-line-strong hover:text-fg">
            <Wallpaper size={14} /> Background
          </button>
        </div>
        <p className="text-[11px] text-fg-subtle">Photos and illustrations stay on this device and are saved inside the project.</p>
      </section>

      <section className="space-y-2">
        <SectionTitle>Decorative elements</SectionTitle>
        <div className="grid grid-cols-2 gap-1.5">
          {PATTERN_LIBRARY.map((p) => {
            const aspect = p.aspect ?? w / h;
            const bw = aspect >= 1 ? s * 0.6 : s * 0.6 * aspect;
            const bh = bw / aspect;
            const make = () =>
              pattern(uid('pat'), p.aspect ? centre(bw, bh) : { x: 0, y: 0, w, h }, p.kind, p.colors, Math.floor(Math.random() * 1e6), p.params, { name: p.label });
            const previewScene = elementPreview(p);
            return (
              <button key={p.kind} onClick={() => add(make())} className="group overflow-hidden rounded-md border border-line bg-raised text-left hover:border-line-strong" title={`Add ${p.label}`}>
                <ScenePreview scene={previewScene} width={120} label={p.label} />
                <span className="block px-2 py-1 text-[11px] text-fg-muted group-hover:text-fg">{p.label}</span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
