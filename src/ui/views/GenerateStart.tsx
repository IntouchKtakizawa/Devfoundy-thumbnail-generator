import { Sparkles } from 'lucide-react';
import { useMemo, useState } from 'react';
import { FORMATS } from '../../core/util';
import type { FormatId } from '../../core/types';
import { useStudio } from '../../store/studio';
import { allTemplates, DEFAULT_TEMPLATE_ID, getTemplate } from '../../templates/registry';
import { ScenePreview } from '../components/ScenePreview';
import { Button, Field, Modal, Select, TextInput } from '../components/primitives';
import { previewScene, TemplatePicker } from './Templates';

const EXAMPLES = ['Why Bugs Are Called Bugs', 'How Binary Works', 'What Is Encryption?', 'Understanding Artificial Intelligence', 'How QR Codes Actually Work'];

/** The core workflow: template -> title -> optional subtitle -> Generate. */
export function GenerateStart() {
  const newDoc = useStudio((s) => s.newDoc);
  const settings = useStudio((s) => s.settings);
  const recents = useStudio((s) => s.recents);
  const [templateId, setTemplateId] = useState(recents[0] ?? DEFAULT_TEMPLATE_ID);
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [format, setFormat] = useState<FormatId>(settings.defaultFormat === 'custom' ? 'yt' : settings.defaultFormat);
  const [picker, setPicker] = useState(false);
  const def = getTemplate(templateId);
  const scene = useMemo(() => () => previewScene(def, title, FORMATS.find((f) => f.id === format), subtitle || undefined), [def, title, subtitle, format]);
  const generate = () => {
    if (!title.trim()) return;
    newDoc({ templateId, title: title.trim(), subtitle: subtitle.trim(), format: FORMATS.find((f) => f.id === format) });
  };

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto grid max-w-[1200px] gap-10 p-8 lg:grid-cols-[400px_1fr]">
        <div className="space-y-5">
          <div>
            <h1 className="text-[22px] font-semibold tracking-[-0.02em]">Create a thumbnail</h1>
            <p className="mt-1 text-[13px] text-fg-muted">Pick a template, type the video title, and generate a finished, on-brand composition with four alternatives.</p>
          </div>
          <Field label="1 · Template">
            <button onClick={() => setPicker(true)} className="flex w-full items-center justify-between rounded-md border border-line-strong bg-sunken px-3 py-2 text-left hover:border-fg-subtle" data-testid="choose-template">
              <span>
                <span className="block text-[13px] font-medium">{def.name}</span>
                <span className="block text-[11px] text-fg-subtle">{def.category} · {allTemplates().length} available</span>
              </span>
              <span className="text-[12px] text-brand">Change</span>
            </button>
          </Field>
          <Field label="2 · Video title" htmlFor="gen-title">
            <TextInput
              id="gen-title"
              data-testid="gen-title"
              autoFocus
              maxLength={140}
              placeholder="e.g. How QR Codes Actually Work"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && generate()}
            />
            <div className="flex flex-wrap gap-1 pt-1">
              {EXAMPLES.map((ex) => (
                <button key={ex} onClick={() => setTitle(ex)} className="rounded bg-sunken px-1.5 py-0.5 text-[11px] text-fg-muted hover:text-fg">
                  {ex}
                </button>
              ))}
            </div>
          </Field>
          <Field label="3 · Subtitle" hint="optional" htmlFor="gen-sub">
            <TextInput id="gen-sub" maxLength={120} placeholder="Supporting line" value={subtitle} onChange={(e) => setSubtitle(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && generate()} />
          </Field>
          <Field label="Format">
            <Select aria-label="Format" value={format} onChange={setFormat} options={FORMATS.map((f) => ({ value: f.id, label: `${f.label} · ${f.w}×${f.h}` }))} />
          </Field>
          <Button variant="primary" className="h-10 w-full text-[14px]" icon={<Sparkles size={16} />} onClick={generate} disabled={!title.trim()} data-testid="generate">
            Generate thumbnail
          </Button>
        </div>
        <div className="space-y-2">
          <div className="text-[11px] font-semibold uppercase tracking-[0.1em] text-fg-subtle">Live preview</div>
          <div className="mx-auto overflow-hidden rounded-md border border-line shadow-xl" style={{ maxWidth: format === 'story' ? 380 : format === 'ig-portrait' ? 520 : format === 'ig-square' ? 600 : undefined }}>
            <ScenePreview scene={scene} width={760} eager label="Generated preview" />
          </div>
          <p className="text-[12px] text-fg-subtle">Font sizes, line breaks and keyword emphasis are calculated automatically. You can edit everything after generating.</p>
        </div>
      </div>
      <Modal open={picker} onClose={() => setPicker(false)} title="Choose a template" width={1100}>
        <TemplatePicker
          compact
          title={title}
          onPick={(id) => {
            setTemplateId(id);
            setPicker(false);
          }}
        />
      </Modal>
    </div>
  );
}
