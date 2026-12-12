import { Download, Expand, Frame, Layers, Maximize, Minus, Plus, Redo2, Save, Shapes, SlidersHorizontal, Undo2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useStudio } from '../../store/studio';
import { useScene } from '../hooks';
import { Button, IconButton, Modal } from '../components/primitives';
import { ScenePreview } from '../components/ScenePreview';
import { EditorCanvas } from '../editor/EditorCanvas';
import { ElementsPanel } from '../editor/ElementsPanel';
import { ExportDialog } from '../editor/ExportDialog';
import { LayersPanel } from '../editor/LayersPanel';
import { DesignPanel, LayerPanel } from '../editor/PropertiesPanel';
import { Variations } from '../editor/Variations';
import { TemplatePicker } from './Templates';
import { GenerateStart } from './GenerateStart';

export function Editor() {
  const doc = useStudio((s) => s.doc);
  if (!doc) return <GenerateStart />;
  return <EditorWorkspace />;
}

function EditorWorkspace() {
  const doc = useStudio((s) => s.doc)!;
  const scene = useScene(doc)!;
  const selectedId = useStudio((s) => s.selectedId);
  const select = useStudio((s) => s.select);
  const undo = useStudio((s) => s.undo);
  const redo = useStudio((s) => s.redo);
  const canUndo = useStudio((s) => s.past.length > 0);
  const canRedo = useStudio((s) => s.future.length > 0);
  const rename = useStudio((s) => s.rename);
  const saving = useStudio((s) => s.saving);
  const saveNow = useStudio((s) => s.saveNow);
  const setTemplate = useStudio((s) => s.setTemplate);
  const toast = useStudio((s) => s.toast);
  const [zoom, setZoom] = useState<number | 'fit'>('fit');
  const [fitScale, setFitScale] = useState(1);
  const [leftTab, setLeftTab] = useState<'layers' | 'elements'>('layers');
  const [rightTab, setRightTab] = useState<'design' | 'layer'>('design');
  const [exportOpen, setExportOpen] = useState(false);
  const [preview, setPreview] = useState(false);
  const [picker, setPicker] = useState(false);
  const [safe, setSafe] = useState(false);
  const [bulk, setBulk] = useState<Set<number>>(new Set());
  const onFit = useCallback((s: number) => setFitScale(s), []);
  const scale = zoom === 'fit' ? fitScale : zoom;
  const selected = scene.layers.find((l) => l.id === selectedId) ?? null;

  useEffect(() => setRightTab(selectedId ? 'layer' : 'design'), [selectedId]);
  useEffect(() => {
    const open = () => setExportOpen(true);
    window.addEventListener('df:export', open);
    return () => window.removeEventListener('df:export', open);
  }, []);

  const zoomBy = (f: number) => setZoom(Math.min(4, Math.max(0.1, Math.round(scale * f * 100) / 100)));

  return (
    <div className="flex h-full min-h-0 flex-col">
      {/* toolbar */}
      <div className="flex h-12 shrink-0 items-center gap-2 border-b border-line bg-panel px-3">
        <input
          aria-label="Project name"
          value={doc.name}
          onChange={(e) => rename(e.target.value)}
          className="h-8 w-56 rounded-md border border-transparent bg-transparent px-2 text-[13px] font-medium hover:border-line focus:border-brand focus:outline-none"
        />
        <span className="text-[11px] text-fg-subtle" aria-live="polite" data-testid="save-status">
          {saving === 'saving' ? 'Saving…' : saving === 'saved' ? 'Saved' : saving === 'error' ? 'Save failed' : ''}
        </span>
        <div className="mx-2 h-5 w-px bg-line" />
        <IconButton label="Undo (⌘Z)" onClick={undo} disabled={!canUndo} data-testid="undo">
          <Undo2 size={16} />
        </IconButton>
        <IconButton label="Redo (⇧⌘Z)" onClick={redo} disabled={!canRedo} data-testid="redo">
          <Redo2 size={16} />
        </IconButton>
        <div className="mx-2 h-5 w-px bg-line" />
        <IconButton label="Zoom out" onClick={() => zoomBy(1 / 1.25)}>
          <Minus size={15} />
        </IconButton>
        <button className="w-14 text-center text-[12px] tabular-nums text-fg-muted hover:text-fg" onClick={() => setZoom('fit')} title="Fit to screen">
          {Math.round(scale * 100)}%
        </button>
        <IconButton label="Zoom in" onClick={() => zoomBy(1.25)}>
          <Plus size={15} />
        </IconButton>
        <IconButton label="Fit to screen" onClick={() => setZoom('fit')} active={zoom === 'fit'}>
          <Maximize size={15} />
        </IconButton>
        <IconButton label="Show safe area" onClick={() => setSafe(!safe)} active={safe}>
          <Frame size={15} />
        </IconButton>
        <div className="flex-1" />
        <span className="text-[12px] text-fg-subtle tabular-nums">{doc.format.w}×{doc.format.h}</span>
        <IconButton label="Fullscreen preview" onClick={() => setPreview(true)} data-testid="fullscreen">
          <Expand size={15} />
        </IconButton>
        <Button variant="ghost" icon={<Save size={14} />} onClick={() => void saveNow().then(() => toast('success', 'Project saved'))}>
          Save
        </Button>
        <Button variant="primary" icon={<Download size={14} />} onClick={() => setExportOpen(true)} data-testid="open-export">
          Export
        </Button>
      </div>

      <div className="flex min-h-0 flex-1">
        {/* left dock */}
        <aside className="flex w-60 shrink-0 flex-col border-r border-line bg-panel">
          <div className="flex border-b border-line p-1">
            {(
              [
                ['layers', 'Layers', Layers],
                ['elements', 'Elements', Shapes],
              ] as const
            ).map(([id, label, Icon]) => (
              <button key={id} onClick={() => setLeftTab(id)} className={`flex h-8 flex-1 items-center justify-center gap-1.5 rounded-md text-[12px] ${leftTab === id ? 'bg-raised text-fg' : 'text-fg-muted hover:text-fg'}`}>
                <Icon size={13} /> {label}
              </button>
            ))}
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto p-2">{leftTab === 'layers' ? <LayersPanel scene={scene} /> : <ElementsPanel scene={scene} />}</div>
        </aside>

        {/* stage */}
        <main className="flex min-w-0 flex-1 flex-col">
          <div className="min-h-0 flex-1">
            <EditorCanvas scene={scene} zoom={zoom} onFitScale={onFit} showSafe={safe} />
          </div>
          <div className="shrink-0 border-t border-line bg-panel px-3 py-2">
            <div className="mb-1.5 flex items-center justify-between text-[11px] text-fg-subtle">
              <span className="font-semibold uppercase tracking-[0.1em]">Variations</span>
              <span>Click to load · tick to bulk export</span>
            </div>
            <Variations
              doc={doc}
              selected={bulk}
              onToggle={(v) => {
                const n = new Set(bulk);
                if (n.has(v)) n.delete(v);
                else n.add(v);
                setBulk(n);
              }}
            />
          </div>
        </main>

        {/* properties */}
        <aside className="flex w-[300px] shrink-0 flex-col border-l border-line bg-panel">
          <div className="flex border-b border-line p-1">
            <button onClick={() => (setRightTab('design'), select(null))} className={`flex h-8 flex-1 items-center justify-center gap-1.5 rounded-md text-[12px] ${rightTab === 'design' ? 'bg-raised text-fg' : 'text-fg-muted hover:text-fg'}`}>
              <SlidersHorizontal size={13} /> Design
            </button>
            <button disabled={!selected} onClick={() => setRightTab('layer')} className={`flex h-8 flex-1 items-center justify-center gap-1.5 rounded-md text-[12px] disabled:opacity-40 ${rightTab === 'layer' ? 'bg-raised text-fg' : 'text-fg-muted hover:text-fg'}`}>
              <Layers size={13} /> {selected ? selected.name.slice(0, 18) : 'Layer'}
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto p-4" data-testid="properties">
            {rightTab === 'layer' && selected ? <LayerPanel layer={selected} scene={scene} doc={doc} /> : <DesignPanel doc={doc} onChangeTemplate={() => setPicker(true)} />}
          </div>
        </aside>
      </div>

      <ExportDialog open={exportOpen} onClose={() => setExportOpen(false)} doc={doc} scene={scene} bulk={bulk} />
      <Modal open={picker} onClose={() => setPicker(false)} title="Switch template" width={1100}>
        <TemplatePicker
          compact
          title={doc.source.title}
          onPick={(id) => {
            setTemplate(id);
            setPicker(false);
          }}
        />
      </Modal>
      {preview && <FullscreenPreview onClose={() => setPreview(false)} />}
    </div>
  );
}

function FullscreenPreview({ onClose }: { onClose: () => void }) {
  const doc = useStudio((s) => s.doc)!;
  const scene = useScene(doc)!;
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  const vw = window.innerWidth - 80;
  const vh = window.innerHeight - 120;
  const width = Math.min(vw, (vh * scene.w) / scene.h);
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-black/95" onClick={onClose} role="dialog" aria-label="Fullscreen preview">
      <div style={{ width }} className="shadow-2xl">
        <ScenePreview scene={scene} width={width} eager label="Fullscreen preview" />
      </div>
      <div className="flex items-end gap-6 text-[12px] text-white/50">
        <span>{scene.w}×{scene.h} · Esc or click to close</span>
        <span className="flex items-end gap-2">
          Feed size
          <span className="block" style={{ width: 168 }}>
            <ScenePreview scene={scene} width={168} eager label="Preview at feed size" />
          </span>
        </span>
      </div>
    </div>
  );
}
