import { Copy, FileUp, FolderOpen, Pencil, Search, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { ProjectDoc } from '../../core/types';
import { uid } from '../../core/util';
import { projects } from '../../lib/db';
import { useStudio } from '../../store/studio';
import { getTemplate, hasTemplate } from '../../templates/registry';
import { Button, Empty, Modal, PageHeader, TextInput } from '../components/primitives';

/** Validate an imported project file. Rejects anything that is not a DevFoundy project. */
export function parseProjectFile(text: string): ProjectDoc {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('This file is not valid JSON.');
  }
  const obj = data as { kind?: string; project?: ProjectDoc };
  const p = obj?.kind === 'devfoundy-thumbnail-project' ? obj.project : (data as ProjectDoc);
  if (!p || typeof p !== 'object' || !p.source || typeof p.source.title !== 'string' || !p.format || typeof p.format.w !== 'number')
    throw new Error('This file is not a DevFoundy Thumbnail Studio project.');
  const now = Date.now();
  return {
    ...p,
    id: uid('proj'),
    name: String(p.name ?? p.source.title).slice(0, 120),
    createdAt: now,
    updatedAt: now,
    overrides: p.overrides ?? {},
    userLayers: (p.userLayers ?? []).filter((l) => l && l.type !== 'logo'),
    order: p.order ?? [],
    source: { ...p.source, templateId: hasTemplate(p.source.templateId) ? p.source.templateId : 'the-future-is-built', keywords: p.source.keywords ?? [], label: p.source.label ?? '', subtitle: p.source.subtitle ?? '' },
    version: 1,
  };
}

export function ProjectsView() {
  const openDoc = useStudio((s) => s.openDoc);
  const toast = useStudio((s) => s.toast);
  const current = useStudio((s) => s.doc);
  const closeDoc = useStudio((s) => s.closeDoc);
  const [list, setList] = useState<ProjectDoc[] | null>(null);
  const [q, setQ] = useState('');
  const [renaming, setRenaming] = useState<ProjectDoc | null>(null);
  const [confirm, setConfirm] = useState<ProjectDoc | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const load = useCallback(() => {
    projects
      .list()
      .then(setList)
      .catch((e) => {
        setList([]);
        toast('error', `Could not read projects: ${(e as Error).message}`);
      });
  }, [toast]);
  useEffect(load, [load]);

  const filtered = (list ?? []).filter((p) => !q || `${p.name} ${p.source.title} ${getTemplate(p.source.templateId).name}`.toLowerCase().includes(q.toLowerCase()));

  const duplicate = async (p: ProjectDoc) => {
    const now = Date.now();
    await projects.put({ ...p, id: uid('proj'), name: `${p.name} (copy)`, createdAt: now, updatedAt: now });
    toast('success', 'Project duplicated');
    load();
  };
  const remove = async (p: ProjectDoc) => {
    await projects.remove(p.id);
    if (current?.id === p.id) closeDoc();
    setConfirm(null);
    toast('success', `Deleted “${p.name}”`);
    load();
  };
  const importFile = async (f: File | undefined) => {
    if (!f) return;
    try {
      const doc = parseProjectFile(await f.text());
      await projects.put(doc);
      toast('success', `Imported “${doc.name}”`);
      openDoc(doc);
    } catch (e) {
      toast('error', (e as Error).message);
    }
  };

  return (
    <div className="mx-auto max-w-[1200px] space-y-6 p-8">
      <PageHeader
        title="My projects"
        description="Every thumbnail is saved automatically in this browser. Export a project as JSON to move it to another machine."
        actions={
          <>
            <input ref={fileRef} type="file" accept=".json,application/json" className="hidden" data-testid="import-input" onChange={(e) => (void importFile(e.target.files?.[0]), (e.target.value = ''))} />
            <Button icon={<FileUp size={14} />} onClick={() => fileRef.current?.click()}>
              Import project
            </Button>
          </>
        }
      />
      <div className="relative w-72">
        <Search size={14} className="pointer-events-none absolute left-2.5 top-2.5 text-fg-subtle" />
        <TextInput aria-label="Search projects" placeholder="Search projects" value={q} onChange={(e) => setQ(e.target.value)} className="pl-8" />
      </div>
      {list === null ? (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">{[0, 1, 2, 3].map((i) => <div key={i} className="aspect-video animate-pulse rounded-md bg-panel" />)}</div>
      ) : filtered.length === 0 ? (
        <Empty icon={<FolderOpen size={28} />} title={q ? 'No matching projects' : 'No projects yet'} body={q ? 'Try a different search.' : 'Generated thumbnails appear here automatically.'} />
      ) : (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4" data-testid="project-grid">
          {filtered.map((p) => (
            <div key={p.id} className="group overflow-hidden rounded-md border border-line bg-panel">
              <button className="block w-full" onClick={() => openDoc(p)} aria-label={`Open ${p.name}`}>
                <div className="aspect-video bg-[#0d0c11]">{p.thumbnail && <img src={p.thumbnail} alt="" className="h-full w-full object-contain" loading="lazy" />}</div>
              </button>
              <div className="flex items-center gap-1 px-2.5 py-2">
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[13px] font-medium">{p.name}</div>
                  <div className="truncate text-[11px] text-fg-subtle">
                    {p.format.w}×{p.format.h} · {new Date(p.updatedAt).toLocaleDateString()}
                  </div>
                </div>
                <button aria-label={`Rename ${p.name}`} className="rounded p-1.5 text-fg-subtle hover:bg-raised hover:text-fg" onClick={() => setRenaming(p)}>
                  <Pencil size={13} />
                </button>
                <button aria-label={`Duplicate ${p.name}`} className="rounded p-1.5 text-fg-subtle hover:bg-raised hover:text-fg" onClick={() => void duplicate(p)}>
                  <Copy size={13} />
                </button>
                <button aria-label={`Delete ${p.name}`} className="rounded p-1.5 text-fg-subtle hover:bg-raised hover:text-[#ff6b6b]" onClick={() => setConfirm(p)}>
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <RenameDialog
        project={renaming}
        onClose={() => setRenaming(null)}
        onSave={async (name) => {
          if (!renaming) return;
          await projects.put({ ...renaming, name, updatedAt: Date.now() });
          if (current?.id === renaming.id) useStudio.getState().rename(name);
          setRenaming(null);
          load();
        }}
      />
      <Modal open={!!confirm} onClose={() => setConfirm(null)} title="Delete project" width={420}>
        <p className="text-[13px] text-fg-muted">
          Delete “{confirm?.name}” from this browser? This cannot be undone. Export it as JSON first if you may need it again.
        </p>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setConfirm(null)}>
            Cancel
          </Button>
          <Button variant="danger" onClick={() => confirm && void remove(confirm)} data-testid="confirm-delete">
            Delete project
          </Button>
        </div>
      </Modal>
    </div>
  );
}

function RenameDialog({ project, onClose, onSave }: { project: ProjectDoc | null; onClose: () => void; onSave: (name: string) => void }) {
  const [name, setName] = useState('');
  useEffect(() => setName(project?.name ?? ''), [project]);
  return (
    <Modal open={!!project} onClose={onClose} title="Rename project" width={420}>
      <TextInput aria-label="Project name" autoFocus value={name} maxLength={120} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && name.trim() && onSave(name.trim())} />
      <div className="mt-4 flex justify-end gap-2">
        <Button variant="ghost" onClick={onClose}>
          Cancel
        </Button>
        <Button variant="primary" disabled={!name.trim()} onClick={() => onSave(name.trim())}>
          Save
        </Button>
      </div>
    </Modal>
  );
}
