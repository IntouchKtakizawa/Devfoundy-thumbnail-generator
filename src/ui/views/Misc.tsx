import { Check, Download, History as HistoryIcon, ShieldCheck, Trash2, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { ACADEMY_URL, APPROVED_GRADIENTS, FONT_LABELS, LOGO, LOGO_RULES, PRIMARY_COLOURS, SCHOOL, SECONDARY_COLOURS, type FontKey } from '../../brand/tokens';
import type { Scene } from '../../core/types';
import { FORMATS, formatBytes } from '../../core/util';
import { makeLogoLayer } from '../../engine/logo';
import { history, type HistoryEntry } from '../../lib/db';
import { brandFontStatus } from '../../render/assets';
import { resolveFamily } from '../../engine/title';
import { useStudio } from '../../store/studio';
import { getTemplate } from '../../templates/registry';
import { COLLECTIONS } from '../../templates/types';
import { templatesIn } from '../../templates/registry';
import { ScenePreview } from '../components/ScenePreview';
import { Button, Empty, Field, Modal, PageHeader, SectionTitle, Segmented, Select, Slider, Toggle } from '../components/primitives';
import { rect } from '../../core/kit';

function logoSample(bg: string, variant: 'lockup' | 'academy' | 'mark', tone: 'dark' | 'light', plate = false): Scene {
  const logo = makeLogoLayer(560, 160, 'top-left', variant, 0.36, tone, plate);
  logo.x = (560 - logo.w) / 2;
  logo.y = (160 - logo.h) / 2;
  return { w: 560, h: 160, layers: [rect('bg', { x: 0, y: 0, w: 560, h: 160 }, bg, { role: 'background' }), logo] };
}

export function BrandKitView() {
  const status = useMemo(() => brandFontStatus(), []);
  const samples = useMemo(
    () => [
      { label: 'Lockup on night', scene: logoSample('#0d0c11', 'lockup', 'dark') },
      { label: 'Lockup on paper', scene: logoSample('#faf8f1', 'lockup', 'light') },
      { label: 'Academy lockup', scene: logoSample('#3339a9', 'academy', 'dark') },
      { label: 'Mark only', scene: logoSample('#1a191e', 'mark', 'dark') },
      { label: 'Auto plate on orange', scene: logoSample('#fb633e', 'lockup', 'dark', true) },
    ],
    [],
  );
  const settings = useStudio((s) => s.settings);
  return (
    <div className="mx-auto max-w-[1100px] space-y-10 p-8">
      <PageHeader title="Brand kit" description="Official DevFoundy assets from the content-formula repository. Templates draw every colour, gradient and typeface from this kit." />

      <section className="space-y-4">
        <SectionTitle>Logo</SectionTitle>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
          {samples.map((s) => (
            <figure key={s.label} className="overflow-hidden rounded-md border border-line">
              <ScenePreview scene={s.scene} width={340} eager label={s.label} />
              <figcaption className="px-3 py-2 text-[12px] text-fg-muted">{s.label}</figcaption>
            </figure>
          ))}
          <div className="flex flex-col justify-between rounded-md border border-line bg-panel p-3 text-[12px] text-fg-muted">
            <div>
              <div className="font-medium text-fg">Source file</div>
              <code className="font-mono text-[11px]">{LOGO.src}</code>
              <p className="mt-1">48×48 orange tile (#fb633e) with four 6×36 bars at 0°/45°/90°/135°. Copied byte-for-byte from <code className="font-mono">carousel/assets/mark.svg</code>.</p>
            </div>
            <a className="mt-2 inline-flex items-center gap-1 text-brand hover:underline" href={LOGO.src} download="devfoundy-mark.svg">
              <Download size={12} /> Download SVG
            </a>
          </div>
        </div>
        <ul className="space-y-1.5 rounded-md border border-line bg-panel p-4 text-[13px] text-fg-muted">
          {LOGO_RULES.map((r) => (
            <li key={r} className="flex gap-2">
              <ShieldCheck size={14} className="mt-0.5 shrink-0 text-brand" />
              {r}
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-4">
        <SectionTitle>Colours</SectionTitle>
        {[
          ['Primary', PRIMARY_COLOURS],
          ['Secondary', SECONDARY_COLOURS],
        ].map(([label, list]) => (
          <div key={label as string} className="space-y-2">
            <div className="text-[12px] text-fg-subtle">{label as string}</div>
            <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
              {(list as typeof PRIMARY_COLOURS).map((c) => (
                <div key={c.token} className="overflow-hidden rounded-md border border-line">
                  <div className="h-16" style={{ background: c.hex }} />
                  <div className="px-2.5 py-2 text-[12px]">
                    <div className="flex justify-between font-medium">
                      {c.name} <span className="font-mono text-fg-subtle">{c.hex}</span>
                    </div>
                    <div className="text-fg-subtle">{c.use}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
        <div className="space-y-2">
          <div className="text-[12px] text-fg-subtle">Academy school colours</div>
          <div className="flex flex-wrap gap-2">
            {Object.entries(SCHOOL).map(([k, v]) => (
              <div key={k} className="flex items-center gap-2 rounded-md border border-line px-2 py-1 text-[12px]">
                <span className="h-4 w-4 rounded-sm" style={{ background: v }} /> {k} <span className="font-mono text-fg-subtle">{v}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="space-y-2">
          <div className="text-[12px] text-fg-subtle">Approved gradients</div>
          <div className="grid grid-cols-2 gap-2 md:grid-cols-5">
            {APPROVED_GRADIENTS.map((g) => (
              <div key={g.name} className="overflow-hidden rounded-md border border-line">
                <div className="h-14" style={{ background: `linear-gradient(${g.angle}deg, ${g.stops[0]}, ${g.stops[1]})` }} />
                <div className="px-2 py-1.5 text-[12px]">{g.name}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <SectionTitle>Typography</SectionTitle>
        <div className="divide-y divide-line rounded-md border border-line">
          {(Object.keys(FONT_LABELS) as FontKey[]).map((k) => {
            const f = FONT_LABELS[k];
            const brandAvailable = k === 'sans' ? status.sans : k === 'serif' ? status.serif : k === 'mono' ? status.mono : true;
            return (
              <div key={k} className="grid items-center gap-3 px-4 py-3 md:grid-cols-[1fr_260px]">
                <div style={{ fontFamily: resolveFamily(k), fontWeight: k === 'serif' ? 500 : k === 'mono' ? 600 : 800, fontStyle: k === 'serif' ? 'italic' : 'normal', fontSize: 30, letterSpacing: k === 'sans' ? '-0.04em' : undefined }}>
                  {k === 'mono' ? 'LABEL 0101' : k === 'serif' ? 'reality.' : 'Build. Learn.'}
                </div>
                <div className="text-[12px]">
                  <div className="font-medium">{f.label}</div>
                  <div className="text-fg-subtle">{f.role}</div>
                  <div className={`mt-1 flex items-center gap-1 ${brandAvailable ? 'text-[#7fd1b9]' : 'text-[#ffb482]'}`}>
                    {brandAvailable ? <Check size={12} /> : <X size={12} />}
                    {brandAvailable ? `${f.brand} active` : `${f.brand} not installed: using ${f.fallback} (bundled, OFL)`}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        <p className="text-[12px] text-fg-subtle">Helvetica Neue, Iowan Old Style and SF Mono are macOS system fonts and cannot be redistributed. On other systems the bundled open-licence fallbacks are used, which have slightly different metrics; the layout engine re-fits text either way.</p>
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <SectionTitle>Template collections</SectionTitle>
          {COLLECTIONS.map((c) => (
            <div key={c.id} className="rounded-md border border-line bg-panel px-3 py-2 text-[12px]">
              <div className="flex justify-between font-medium">
                {c.label} <span className="text-fg-subtle">{templatesIn({ collection: c.id }).length} templates</span>
              </div>
              <div className="text-fg-subtle">{c.description}</div>
            </div>
          ))}
        </div>
        <div className="space-y-2">
          <SectionTitle>Default export</SectionTitle>
          <div className="rounded-md border border-line bg-panel px-3 py-2 text-[12px] text-fg-muted">
            {settings.exportFormat.toUpperCase()} · {settings.exportScale}× · quality {Math.round(settings.exportQuality * 100)}% · YouTube 2 MB guard {settings.youtubeSafe ? 'on' : 'off'}
            <div className="mt-1 text-fg-subtle">Filename pattern: devfoundy-&lt;title&gt;-&lt;width&gt;x&lt;height&gt;.&lt;ext&gt;</div>
          </div>
          <SectionTitle>Academy URL</SectionTitle>
          <code className="block rounded-md border border-line bg-panel px-3 py-2 font-mono text-[12px]">{ACADEMY_URL}</code>
          <p className="text-[11px] text-fg-subtle">Spelling is intentional, as supplied by the brand owner.</p>
        </div>
      </section>
    </div>
  );
}

export function HistoryView() {
  const [list, setList] = useState<HistoryEntry[] | null>(null);
  const [confirm, setConfirm] = useState(false);
  const load = () => void history.list().then(setList).catch(() => setList([]));
  useEffect(load, []);
  return (
    <div className="mx-auto max-w-[1100px] space-y-6 p-8">
      <PageHeader
        title="Export history"
        description="A local record of every exported image (the files themselves are in your downloads folder)."
        actions={list?.length ? <Button variant="ghost" icon={<Trash2 size={14} />} onClick={() => setConfirm(true)}>Clear history</Button> : undefined}
      />
      {list === null ? (
        <div className="h-40 animate-pulse rounded-md bg-panel" />
      ) : list.length === 0 ? (
        <Empty icon={<HistoryIcon size={28} />} title="Nothing exported yet" body="Exports from the editor and batch generator are listed here." />
      ) : (
        <div className="overflow-hidden rounded-md border border-line" data-testid="history-table">
          <table className="w-full text-left text-[12px]">
            <thead className="bg-panel text-[11px] uppercase tracking-wider text-fg-subtle">
              <tr>
                <th className="px-3 py-2 font-medium">Preview</th>
                <th className="px-3 py-2 font-medium">File</th>
                <th className="px-3 py-2 font-medium">Template</th>
                <th className="px-3 py-2 font-medium">Size</th>
                <th className="px-3 py-2 font-medium">Exported</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {list.map((h) => (
                <tr key={h.id}>
                  <td className="px-3 py-2">{h.thumbnail ? <img src={h.thumbnail} alt="" className="h-10 rounded-sm" /> : <div className="h-10 w-16 rounded-sm bg-sunken" />}</td>
                  <td className="px-3 py-2">
                    <div className="font-mono text-[11px]">{h.filename}</div>
                    <div className="text-fg-subtle">{h.title}</div>
                  </td>
                  <td className="px-3 py-2 text-fg-muted">{getTemplate(h.templateId).name}</td>
                  <td className="px-3 py-2 tabular-nums text-fg-muted">
                    {h.width}×{h.height} · {formatBytes(h.bytes)}
                  </td>
                  <td className="px-3 py-2 text-fg-muted">{new Date(h.createdAt).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Modal open={confirm} onClose={() => setConfirm(false)} title="Clear export history" width={420}>
        <p className="text-[13px] text-fg-muted">Remove all {list?.length} entries? Exported files are not affected.</p>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setConfirm(false)}>Cancel</Button>
          <Button variant="danger" onClick={() => void history.clear().then(() => (setConfirm(false), load()))}>Clear history</Button>
        </div>
      </Modal>
    </div>
  );
}

export function SettingsView() {
  const settings = useStudio((s) => s.settings);
  const update = useStudio((s) => s.updateSettings);
  return (
    <div className="mx-auto max-w-[720px] space-y-8 p-8">
      <PageHeader title="Settings" description="Stored locally in this browser." />
      <section className="space-y-4">
        <SectionTitle>Appearance</SectionTitle>
        <Field label="Theme">
          <Segmented label="Theme" value={settings.theme} onChange={(theme) => update({ theme })} options={[{ value: 'dark', label: 'Dark' }, { value: 'light', label: 'Light' }]} />
        </Field>
      </section>
      <section className="space-y-4">
        <SectionTitle>New thumbnails</SectionTitle>
        <Field label="Default format">
          <Select aria-label="Default format" value={settings.defaultFormat} onChange={(defaultFormat) => update({ defaultFormat })} options={FORMATS.map((f) => ({ value: f.id, label: `${f.label} · ${f.w}×${f.h}` }))} />
        </Field>
        <Toggle label="Autosave" description="Save the open project to this browser after every change." checked={settings.autosave} onChange={(autosave) => update({ autosave })} />
      </section>
      <section className="space-y-4">
        <SectionTitle>Export defaults</SectionTitle>
        <Field label="Format">
          <Segmented label="Default export format" value={settings.exportFormat} onChange={(exportFormat) => update({ exportFormat })} options={[{ value: 'png', label: 'PNG' }, { value: 'jpeg', label: 'JPEG' }, { value: 'webp', label: 'WebP' }]} />
        </Field>
        <Slider label="JPEG / WebP quality" min={40} max={100} value={Math.round(settings.exportQuality * 100)} format={(v) => `${v}%`} onChange={(v) => update({ exportQuality: v / 100 })} />
        <Field label="Resolution">
          <Segmented label="Default resolution" value={String(settings.exportScale)} onChange={(v) => update({ exportScale: Number(v) })} options={['0.5', '1', '1.5', '2'].map((v) => ({ value: v, label: `${v}×` }))} />
        </Field>
        <Toggle label="YouTube-compatible compression" description="Keep JPEG/WebP exports under 2 MB." checked={settings.youtubeSafe} onChange={(youtubeSafe) => update({ youtubeSafe })} />
      </section>
      <section className="space-y-2 text-[12px] text-fg-subtle">
        <SectionTitle>Keyboard shortcuts</SectionTitle>
        <ul className="grid grid-cols-2 gap-x-6 gap-y-1">
          {[
            ['⌘Z', 'Undo'],
            ['⇧⌘Z / ⌘Y', 'Redo'],
            ['⌘D', 'Duplicate layer'],
            ['⌫ / Delete', 'Delete layer'],
            ['⌘S', 'Save project'],
            ['⌘E', 'Export'],
            ['Arrows (+⇧)', 'Nudge 1px (10px)'],
            ['Esc', 'Deselect'],
          ].map(([k, v]) => (
            <li key={k} className="flex justify-between border-b border-line py-1">
              <span>{v}</span>
              <kbd className="font-mono text-fg-muted">{k}</kbd>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
