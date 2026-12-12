import { AlertTriangle, CheckCircle2, Download, FileJson, Loader2, ShieldAlert } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type { ProjectDoc, Scene } from '../../core/types';
import { exportFilename, formatBytes, slugify } from '../../core/util';
import { validateScene } from '../../engine/validate';
import { downloadBlob, encodeCanvas, ExportBlockedError, exportScene, projectToJson, renderValidated, thumbnailDataUrl, zipFiles, YT_LIMIT, type ImageFormat } from '../../export/exporter';
import { history } from '../../lib/db';
import { drawScene } from '../../render/draw';
import { useStudio } from '../../store/studio';
import { compose } from '../hooks';
import { Button, Field, Modal, Segmented, Slider, Toggle } from '../components/primitives';
import { VARIANT_LABELS, variationDocs } from './Variations';

export function ExportDialog({ open, onClose, doc, scene, bulk }: { open: boolean; onClose: () => void; doc: ProjectDoc; scene: Scene; bulk: Set<number> }) {
  const settings = useStudio((s) => s.settings);
  const updateSettings = useStudio((s) => s.updateSettings);
  const toast = useStudio((s) => s.toast);
  const [format, setFormat] = useState<ImageFormat>(settings.exportFormat);
  const [quality, setQuality] = useState(Math.round(settings.exportQuality * 100));
  const [scale, setScale] = useState(settings.exportScale);
  const [yt, setYt] = useState(settings.youtubeSafe);
  const [estimate, setEstimate] = useState<{ bytes: number; q: number; notes: string[] } | null | 'blocked'>(null);
  const [busy, setBusy] = useState(false);
  const [blockedMsg, setBlockedMsg] = useState<string | null>(null);

  const issues = useMemo(() => (open ? validateScene(scene, { checkAssets: false }) : []), [open, scene]);
  const W = Math.round(scene.w * scale);
  const H = Math.round(scene.h * scale);
  const ext = format === 'jpeg' ? 'jpg' : format;
  const filename = exportFilename(doc.source.title, W, H, ext);

  // Real size estimate: encode the actual image (debounced).
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setEstimate(null);
    const t = setTimeout(async () => {
      try {
        const c = await renderValidated(scene, scale);
        const r = await encodeCanvas(c, { format, quality: quality / 100, scale, youtubeSafe: yt });
        c.width = c.height = 0;
        if (!cancelled) {
          setEstimate({ bytes: r.blob.size, q: r.quality, notes: r.notes });
          setBlockedMsg(null);
        }
      } catch (e) {
        if (!cancelled) {
          setEstimate('blocked');
          setBlockedMsg(e instanceof ExportBlockedError ? e.message : (e as Error).message);
        }
      }
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [open, scene, format, quality, scale, yt]);

  const remember = () => updateSettings({ exportFormat: format, exportQuality: quality / 100, exportScale: scale, youtubeSafe: yt });

  const record = async (r: { filename: string; width: number; height: number; bytes: number }, thumbScene: Scene) => {
    try {
      const c = document.createElement('canvas');
      const s = 320 / thumbScene.w;
      c.width = 320;
      c.height = Math.round(thumbScene.h * s);
      const ctx = c.getContext('2d')!;
      ctx.scale(s, s);
      drawScene(ctx, thumbScene);
      await history.add({ projectId: doc.id, title: doc.source.title, filename: r.filename, format: ext, width: r.width, height: r.height, bytes: r.bytes, templateId: doc.source.templateId, thumbnail: thumbnailDataUrl(c), createdAt: Date.now() });
    } catch {
      /* history is best-effort */
    }
  };

  const onExport = async () => {
    setBusy(true);
    try {
      remember();
      const r = await exportScene(scene, doc.source.title, { format, quality: quality / 100, scale, youtubeSafe: yt });
      downloadBlob(r.blob, r.filename);
      await record(r, scene);
      toast('success', `Exported ${r.filename} (${formatBytes(r.bytes)})`);
      r.notes.forEach((n) => toast('info', n));
      onClose();
    } catch (e) {
      toast('error', e instanceof ExportBlockedError ? e.message : `Export failed: ${(e as Error).message}`);
      setBlockedMsg((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const onBulk = async () => {
    setBusy(true);
    try {
      remember();
      const docs = variationDocs(doc).filter((_, i) => bulk.has(i));
      const files: { name: string; blob: Blob }[] = [];
      for (let i = 0; i < docs.length; i++) {
        const v = docs[i].source.variant;
        const sc = v === doc.source.variant ? scene : compose({ ...docs[i], overrides: {}, order: [] });
        const r = await exportScene(sc, doc.source.title, { format, quality: quality / 100, scale, youtubeSafe: yt }, `v${v + 1}-${slugify(VARIANT_LABELS[v])}`);
        files.push({ name: r.filename, blob: r.blob });
        await record(r, sc);
        await new Promise((res) => setTimeout(res, 0));
      }
      const zip = await zipFiles(files);
      const name = `devfoundy-${slugify(doc.source.title)}-variations.zip`;
      downloadBlob(zip, name);
      toast('success', `Exported ${files.length} variations as ${name}`);
      onClose();
    } catch (e) {
      toast('error', (e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const errors = issues.filter((i) => i.level === 'error');
  const warnings = issues.filter((i) => i.level === 'warning');
  const blocked = errors.length > 0 || estimate === 'blocked';

  return (
    <Modal open={open} onClose={onClose} title="Export thumbnail" width={600}>
      <div className="grid gap-5 md:grid-cols-[1fr_220px]">
        <div className="space-y-4">
          <Field label="Format">
            <Segmented label="Format" value={format} onChange={setFormat} options={[{ value: 'png', label: 'PNG' }, { value: 'jpeg', label: 'JPEG' }, { value: 'webp', label: 'WebP' }]} />
          </Field>
          {format !== 'png' && <Slider label="Quality" min={40} max={100} value={quality} format={(v) => `${v}%`} onChange={setQuality} />}
          <Field label="Resolution">
            <Segmented
              label="Resolution"
              value={String(scale)}
              onChange={(v) => setScale(Number(v))}
              options={[0.5, 1, 1.5, 2].map((s) => ({ value: String(s), label: `${Math.round(scene.w * s)}×${Math.round(scene.h * s)}` }))}
            />
          </Field>
          <Toggle label="YouTube-compatible compression" description="Keeps JPEG/WebP files under YouTube’s 2 MB thumbnail limit." checked={yt} onChange={setYt} />
        </div>
        <div className="space-y-2 rounded-md border border-line bg-sunken p-3 text-[12px]">
          <div className="text-fg-subtle">File</div>
          <div className="break-all font-mono text-[11px]" data-testid="export-filename">{filename}</div>
          <div className="pt-2 text-fg-subtle">Estimated size</div>
          <div className="text-[18px] font-semibold tabular-nums" data-testid="export-size">
            {estimate === null ? <Loader2 size={16} className="animate-spin" /> : estimate === 'blocked' ? '—' : formatBytes(estimate.bytes)}
          </div>
          {estimate && estimate !== 'blocked' && (
            <div className={estimate.bytes > YT_LIMIT ? 'text-[#ffb482]' : 'text-fg-subtle'}>
              {estimate.bytes > YT_LIMIT ? 'Over YouTube’s 2 MB limit' : 'Within YouTube’s 2 MB limit'}
              {format !== 'png' && estimate.q !== quality / 100 && ` · quality ${Math.round(estimate.q * 100)}%`}
            </div>
          )}
        </div>
      </div>

      <div className="mt-4 space-y-1.5" data-testid="export-checks">
        {blocked ? (
          <div className="flex items-start gap-2 rounded-md border border-[#ff6b6b55] bg-[#ff6b6b10] p-2.5 text-[12px] text-[#ffb0b0]">
            <ShieldAlert size={15} className="mt-px shrink-0" />
            <div>
              <div className="font-semibold">Export blocked</div>
              {[...errors.map((e) => e.message), ...(blockedMsg ? [blockedMsg] : [])].filter((m, i, a) => a.indexOf(m) === i).map((m) => (
                <div key={m}>{m}</div>
              ))}
            </div>
          </div>
        ) : estimate === null ? (
          <div className="flex items-center gap-2 text-[12px] text-fg-muted">
            <Loader2 size={14} className="animate-spin" /> Checking branding…
          </div>
        ) : (
          <div className="flex items-center gap-2 text-[12px] text-[#7fd1b9]">
            <CheckCircle2 size={14} /> Branding validated: official DevFoundy logo present, visible and on top.
          </div>
        )}
        {warnings.map((w) => (
          <div key={w.code + w.layerId} className="flex items-center gap-2 text-[12px] text-[#ffb482]">
            <AlertTriangle size={13} /> {w.message}
          </div>
        ))}
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4">
        <Button variant="ghost" icon={<FileJson size={14} />} onClick={() => downloadBlob(projectToJson(doc), `devfoundy-${slugify(doc.name)}.devfoundy.json`)}>
          Project JSON
        </Button>
        <div className="flex gap-2">
          {bulk.size > 0 && (
            <Button disabled={busy || blocked} onClick={onBulk} data-testid="export-bulk">
              Export {bulk.size} variation{bulk.size > 1 ? 's' : ''} (ZIP)
            </Button>
          )}
          <Button variant="primary" disabled={busy || blocked || estimate === null} icon={busy ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />} onClick={onExport} data-testid="export-download">
            Download {format.toUpperCase()}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
