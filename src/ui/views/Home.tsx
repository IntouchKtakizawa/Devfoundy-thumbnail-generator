import { ArrowRight, History, LayoutTemplate, ListPlus, RotateCcw, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { ProjectDoc } from '../../core/types';
import { projects } from '../../lib/db';
import { useStudio } from '../../store/studio';
import { allTemplates, getTemplate } from '../../templates/registry';
import { Button } from '../components/primitives';
import { TemplateCard } from './Templates';

export function Home() {
  const setView = useStudio((s) => s.setView);
  const newDoc = useStudio((s) => s.newDoc);
  const openDoc = useStudio((s) => s.openDoc);
  const recoverId = useStudio((s) => s.recoverId);
  const favourites = useStudio((s) => s.favourites);
  const toggleFavourite = useStudio((s) => s.toggleFavourite);
  const [recent, setRecent] = useState<ProjectDoc[] | null>(null);
  const [recover, setRecover] = useState<ProjectDoc | null>(null);

  useEffect(() => {
    projects
      .list()
      .then((l) => {
        setRecent(l.slice(0, 4));
        if (recoverId) setRecover(l.find((p) => p.id === recoverId) ?? null);
      })
      .catch(() => setRecent([]));
  }, [recoverId]);

  const featured = ['the-future-is-built', 'cyber-grid', 'computer-science-explained', 'code-editor', 'did-you-know', 'new-course-launch', 'high-contrast-trailer', 'terminal-interface']
    .map((id) => allTemplates().find((t) => t.id === id))
    .filter(Boolean)
    .slice(0, 4);

  return (
    <div className="mx-auto max-w-[1200px] space-y-10 p-8">
      <section className="flex flex-wrap items-end justify-between gap-6 border-b border-line pb-8">
        <div>
          <div className="mb-2 font-mono text-[11px] uppercase tracking-[0.22em] text-brand">DevFoundy Thumbnail Studio</div>
          <h1 className="max-w-xl text-[32px] font-extrabold leading-[1.05] tracking-[-0.04em]">
            Title in. <span className="font-serif font-medium italic text-blue-light">On-brand thumbnail</span> out.
          </h1>
          <p className="mt-3 max-w-xl text-[14px] text-fg-muted">{allTemplates().length} templates, automatic typography and keyword emphasis, and the official DevFoundy logo protected in every export.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" icon={<ListPlus size={15} />} onClick={() => setView('batch')}>
            Batch generate
          </Button>
          <Button variant="primary" icon={<Sparkles size={15} />} onClick={() => (useStudio.getState().closeDoc(), setView('create'))} data-testid="home-create">
            Create thumbnail
          </Button>
        </div>
      </section>

      {recover && (
        <div className="flex items-center justify-between gap-4 rounded-md border border-line bg-panel px-4 py-3">
          <div className="flex items-center gap-3">
            <RotateCcw size={16} className="text-brand" />
            <div>
              <div className="text-[13px] font-medium">Recover your last session</div>
              <div className="text-[12px] text-fg-subtle">
                “{recover.name}” · autosaved {new Date(recover.updatedAt).toLocaleString()}
              </div>
            </div>
          </div>
          <div className="flex gap-2">
            <Button variant="ghost" size="sm" onClick={() => setRecover(null)}>
              Dismiss
            </Button>
            <Button size="sm" onClick={() => openDoc(recover)} data-testid="recover">
              Reopen
            </Button>
          </div>
        </div>
      )}

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-[11px] font-semibold uppercase tracking-[0.1em] text-fg-subtle">Recent projects</h2>
          <button className="flex items-center gap-1 text-[12px] text-fg-muted hover:text-fg" onClick={() => setView('projects')}>
            All projects <ArrowRight size={12} />
          </button>
        </div>
        {recent === null ? (
          <div className="h-32 animate-pulse rounded-md bg-panel" />
        ) : recent.length === 0 ? (
          <p className="rounded-md border border-dashed border-line-strong px-4 py-8 text-center text-[13px] text-fg-muted">No projects yet. Generate your first thumbnail and it will be saved here automatically.</p>
        ) : (
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {recent.map((p) => (
              <button key={p.id} onClick={() => openDoc(p)} className="overflow-hidden rounded-md border border-line text-left hover:border-fg-subtle">
                <div className="aspect-video bg-[#0d0c11]">{p.thumbnail && <img src={p.thumbnail} alt="" className="h-full w-full object-contain" />}</div>
                <div className="px-2.5 py-2">
                  <div className="truncate text-[13px] font-medium">{p.name}</div>
                  <div className="truncate text-[11px] text-fg-subtle">{getTemplate(p.source.templateId).name}</div>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-[11px] font-semibold uppercase tracking-[0.1em] text-fg-subtle">Start from a template</h2>
          <button className="flex items-center gap-1 text-[12px] text-fg-muted hover:text-fg" onClick={() => setView('templates')}>
            <LayoutTemplate size={12} /> Browse all
          </button>
        </div>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {featured.map((d) => (
            <TemplateCard key={d!.id} def={d!} onPick={(id) => newDoc({ templateId: id })} favourite={favourites.includes(d!.id)} onFavourite={toggleFavourite} />
          ))}
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        {[
          { icon: Sparkles, t: 'Smart title engine', b: 'Keyword detection, balanced line breaks and automatic font fitting. Your words are never reordered or rewritten.' },
          { icon: History, t: 'Saved automatically', b: 'Projects and export history live in this browser (IndexedDB). No account needed.' },
          { icon: LayoutTemplate, t: 'Every aspect ratio', b: 'Templates recompose for YouTube, Instagram square/portrait and Shorts covers instead of stretching.' },
        ].map(({ icon: Icon, t, b }) => (
          <div key={t} className="rounded-md border border-line bg-panel p-4">
            <Icon size={16} className="text-brand" />
            <div className="mt-2 text-[13px] font-semibold">{t}</div>
            <p className="mt-1 text-[12px] text-fg-muted">{b}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
