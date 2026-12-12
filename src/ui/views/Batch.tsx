import { AlertTriangle, CheckCircle2, Download, Loader2, Pencil, RefreshCw, ShieldAlert, Sparkles } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import type { FormatId, ProjectDoc } from '../../core/types';
import { FORMATS, slugify, yieldToMain } from '../../core/util';
import { BATCH_LIMIT, parseTitles, planBatch } from '../../engine/batch';
import { validateScene } from '../../engine/validate';
import { downloadBlob, ExportBlockedError, exportScene, zipFiles, type ImageFormat } from '../../export/exporter';
import { history, projects } from '../../lib/db';
import { useStudio } from '../../store/studio';
import { allTemplates, getTemplate } from '../../templates/registry';
import { COLLECTIONS, type Collection } from '../../templates/types';
import { compose } from '../hooks';
import { ScenePreview } from '../components/ScenePreview';
import { Button, Field, PageHeader, Segmented, Select, TextInput } from '../components/primitives';

const SAMPLE = ['Why Bugs Are Called Bugs', 'How Binary Works', 'What Is Encryption?', 'How QR Codes Work', 'The Future of AI'].join('\n');

interface Item {
  doc: ProjectDoc;
  selected: boolean;
}

export function BatchView() {
  const openDoc = useStudio((s) => s.openDoc);
  const toast = useStudio((s) => s.toast);
  const settings = useStudio((s) => s.settings);
  const [text, setText] = useState(SAMPLE);
  const [mode, setMode] = useState<'template' | 'collection'>('template');
  const [templateId, setTemplateId] = useState('computer-science-explained');
  const [collection, setCollection] = useState<Collection>('educational');
  const [format, setFormat] = useState<FormatId>('yt');
  const [subtitle, setSubtitle] = useState('');
  const [exportFormat, setExportFormat] = useState<ImageFormat>(settings.exportFormat);
  const [items, setItems] = useState<Item[]>([]);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const cancelRef = useRef(false);
  const titles = parseTitles(text);

  const generate = () => {
    const docs = planBatch(titles, { mode, templateId, collection, subtitle: subtitle.trim(), format: FORMATS.find((f) => f.id === format)! });
    setItems(docs.map((doc) => ({ doc, selected: true })));
  };

  const regenerate = (i: number) =>
    setItems((list) => list.map((it, j) => (j === i ? { ...it, doc: { ...it.doc, source: { ...it.doc.source, seed: Math.floor(Math.random() * 1e9) } } } : it)));

  const edit = async (it: Item) => {
    await projects.put(it.doc);
    openDoc(it.doc);
  };

  const run = async (onlySelected: boolean) => {
    const list = items.filter((it) => !onlySelected || it.selected);
    if (!list.length) return;
    cancelRef.current = false;
    setProgress({ done: 0, total: list.length });
    const files: { name: string; blob: Blob }[] = [];
    const failed: string[] = [];
    for (let i = 0; i < list.length; i++) {
      if (cancelRef.current) break;
      const d = list[i].doc;
      try {
        const scene = compose(d);
        const r = await exportScene(scene, d.source.title, { format: exportFormat, quality: settings.exportQuality, scale: 1, youtubeSafe: settings.youtubeSafe });
        files.push({ name: r.filename, blob: r.blob });
        void history.add({ title: d.source.title, filename: r.filename, format: exportFormat, width: r.width, height: r.height, bytes: r.bytes, templateId: d.source.templateId, thumbnail: '', createdAt: Date.now() });
      } catch (e) {
        failed.push(`${d.source.title}: ${e instanceof ExportBlockedError ? e.message : (e as Error).message}`);
      }
      setProgress({ done: i + 1, total: list.length });
      await yieldToMain(); // keep the UI responsive between renders
    }
    if (files.length) {
      const zip = await zipFiles(files);
      downloadBlob(zip, `devfoundy-thumbnails-${files.length}-${slugify(new Date().toISOString().slice(0, 10))}.zip`);
      toast('success', `Exported ${files.length} thumbnail${files.length > 1 ? 's' : ''} as ZIP`);
    }
    failed.forEach((f) => toast('error', f));
    setProgress(null);
  };

  const selectedCount = items.filter((i) => i.selected).length;

  return (
    <div className="mx-auto max-w-[1300px] space-y-6 p-8">
      <PageHeader title="Batch generation" description={`Paste up to ${BATCH_LIMIT} video titles, one per line. Every thumbnail is composed automatically and must pass branding validation before it can be exported.`} />
      <div className="grid gap-8 lg:grid-cols-[360px_1fr]">
        <div className="space-y-4">
          <Field label="Video titles" hint={`${titles.length} / ${BATCH_LIMIT}`} htmlFor="batch-titles">
            <textarea id="batch-titles" data-testid="batch-titles" rows={9} value={text} onChange={(e) => setText(e.target.value)} className="w-full rounded-md border border-line-strong bg-sunken px-2.5 py-2 font-mono text-[12px] leading-relaxed text-fg focus:border-brand focus:outline-none" />
          </Field>
          <Field label="Design source">
            <Segmented label="Design source" value={mode} onChange={setMode} options={[{ value: 'template', label: 'One template' }, { value: 'collection', label: 'Collection' }]} />
          </Field>
          {mode === 'template' ? (
            <Field label="Template">
              <Select aria-label="Template" value={templateId} onChange={setTemplateId} options={allTemplates().map((t) => ({ value: t.id, label: `${t.name} · ${t.category}` }))} />
            </Field>
          ) : (
            <Field label="Collection" hint="rotates templates">
              <Select aria-label="Collection" value={collection} onChange={setCollection} options={COLLECTIONS.map((c) => ({ value: c.id, label: c.label }))} />
            </Field>
          )}
          <Field label="Shared subtitle" hint="optional">
            <TextInput value={subtitle} onChange={(e) => setSubtitle(e.target.value)} placeholder="e.g. DevFoundy Academy" />
          </Field>
          <div className="grid grid-cols-2 gap-2">
            <Field label="Format">
              <Select aria-label="Format" value={format} onChange={setFormat} options={FORMATS.map((f) => ({ value: f.id, label: `${f.w}×${f.h}` }))} />
            </Field>
            <Field label="File type">
              <Select aria-label="File type" value={exportFormat} onChange={setExportFormat} options={[{ value: 'png', label: 'PNG' }, { value: 'jpeg', label: 'JPEG' }, { value: 'webp', label: 'WebP' }]} />
            </Field>
          </div>
          <Button variant="primary" className="h-10 w-full" icon={<Sparkles size={15} />} disabled={!titles.length} onClick={generate} data-testid="batch-generate">
            Generate {titles.length} thumbnail{titles.length === 1 ? '' : 's'}
          </Button>
        </div>

        <div className="space-y-3">
          {items.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-line bg-panel px-3 py-2">
              <label className="flex items-center gap-2 text-[12px] text-fg-muted">
                <input type="checkbox" className="accent-[#fb633e]" checked={selectedCount === items.length} onChange={(e) => setItems(items.map((i) => ({ ...i, selected: e.target.checked })))} />
                {selectedCount} of {items.length} selected
              </label>
              {progress ? (
                <div className="flex items-center gap-3 text-[12px]">
                  <Loader2 size={14} className="animate-spin text-brand" />
                  Rendering {progress.done}/{progress.total}
                  <div className="h-1 w-32 overflow-hidden rounded bg-sunken">
                    <div className="h-full bg-brand transition-all" style={{ width: `${(progress.done / progress.total) * 100}%` }} />
                  </div>
                  <Button size="sm" variant="ghost" onClick={() => (cancelRef.current = true)}>
                    Cancel
                  </Button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <Button size="sm" disabled={!selectedCount} icon={<Download size={13} />} onClick={() => void run(true)} data-testid="batch-export-selected">
                    Export selected
                  </Button>
                  <Button size="sm" variant="primary" icon={<Download size={13} />} onClick={() => void run(false)} data-testid="batch-export-all">
                    Download all (ZIP)
                  </Button>
                </div>
              )}
            </div>
          )}
          {items.length === 0 ? (
            <div className="flex h-64 items-center justify-center rounded-md border border-dashed border-line-strong text-[13px] text-fg-muted">Generated thumbnails will appear here.</div>
          ) : (
            <div className="grid grid-cols-2 gap-4 xl:grid-cols-3" data-testid="batch-grid">
              {items.map((it, i) => (
                <BatchCard
                  key={it.doc.id + it.doc.source.seed}
                  item={it}
                  onToggle={() => setItems(items.map((x, j) => (j === i ? { ...x, selected: !x.selected } : x)))}
                  onRegenerate={() => regenerate(i)}
                  onEdit={() => void edit(it)}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function BatchCard({ item, onToggle, onRegenerate, onEdit }: { item: Item; onToggle: () => void; onRegenerate: () => void; onEdit: () => void }) {
  const scene = useMemo(() => compose(item.doc), [item.doc]);
  const issues = useMemo(() => validateScene(scene), [scene]);
  const errors = issues.filter((i) => i.level === 'error');
  const warnings = issues.filter((i) => i.level === 'warning');
  return (
    <div className={`overflow-hidden rounded-md border bg-panel ${item.selected ? 'border-line-strong' : 'border-line opacity-70'}`}>
      <div className="relative" style={{ aspectRatio: `${scene.w} / ${scene.h}` }}>
        <ScenePreview scene={scene} width={320} label={item.doc.source.title} />
        <input type="checkbox" aria-label={`Select ${item.doc.source.title}`} checked={item.selected} onChange={onToggle} className="absolute left-2 top-2 h-4 w-4 accent-[#fb633e]" />
      </div>
      <div className="space-y-1.5 px-2.5 py-2">
        <div className="truncate text-[13px] font-medium">{item.doc.source.title}</div>
        <div className="flex items-center justify-between gap-2">
          <span className="truncate text-[11px] text-fg-subtle">{getTemplate(item.doc.source.templateId).name}</span>
          {errors.length ? (
            <span className="flex items-center gap-1 text-[11px] text-[#ff6b6b]" title={errors.map((e) => e.message).join('\n')}>
              <ShieldAlert size={12} /> Blocked
            </span>
          ) : warnings.length ? (
            <span className="flex items-center gap-1 text-[11px] text-[#ffb482]" title={warnings.map((e) => e.message).join('\n')}>
              <AlertTriangle size={12} /> Check
            </span>
          ) : (
            <span className="flex items-center gap-1 text-[11px] text-[#7fd1b9]" data-testid="batch-valid">
              <CheckCircle2 size={12} /> Valid
            </span>
          )}
        </div>
        <div className="flex gap-1 pt-1">
          <Button size="sm" variant="ghost" icon={<RefreshCw size={12} />} onClick={onRegenerate}>
            Regenerate
          </Button>
          <Button size="sm" variant="ghost" icon={<Pencil size={12} />} onClick={onEdit}>
            Edit
          </Button>
        </div>
      </div>
    </div>
  );
}
