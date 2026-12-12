import { Clock, Search, Star } from 'lucide-react';
import { memo, useMemo, useState } from 'react';
import { FORMATS } from '../../core/util';
import type { Format } from '../../core/types';
import { makeDoc, useStudio } from '../../store/studio';
import { allTemplates, templatesIn } from '../../templates/registry';
import { CATEGORIES, COLLECTIONS, type Category, type Collection, type TemplateDef } from '../../templates/types';
import { compose } from '../hooks';
import { ScenePreview } from '../components/ScenePreview';
import { PageHeader, Select, TextInput } from '../components/primitives';

const PREVIEW_SEED = 7;

export function previewScene(def: TemplateDef, title?: string, format: Format = FORMATS[0], subtitle?: string) {
  const d = makeDoc({ templateId: def.id, title: title?.trim() || def.sample, subtitle: subtitle ?? def.sampleSubtitle ?? '', seed: PREVIEW_SEED, format });
  return compose(d);
}

export const TemplateCard = memo(function TemplateCard({ def, title, onPick, favourite, onFavourite, width = 280 }: { def: TemplateDef; title?: string; onPick: (id: string) => void; favourite: boolean; onFavourite: (id: string) => void; width?: number }) {
  const scene = useMemo(() => () => previewScene(def, title), [def, title]);
  return (
    <div className="group relative">
      <button onClick={() => onPick(def.id)} className="block w-full overflow-hidden rounded-md border border-line text-left transition-colors hover:border-fg-subtle" data-testid={`template-${def.id}`}>
        <div className="aspect-video overflow-hidden bg-[#0d0c11]">
          <ScenePreview scene={scene} width={width} label={`${def.name} preview`} />
        </div>
        <div className="flex items-center justify-between gap-2 px-2.5 py-2">
          <div className="min-w-0">
            <div className="truncate text-[13px] font-medium">{def.name}</div>
            <div className="truncate text-[11px] text-fg-subtle">{def.category}</div>
          </div>
        </div>
      </button>
      <button
        aria-label={favourite ? `Remove ${def.name} from favourites` : `Add ${def.name} to favourites`}
        aria-pressed={favourite}
        onClick={() => onFavourite(def.id)}
        className={`absolute bottom-2.5 right-2 rounded p-1 transition-opacity ${favourite ? 'text-brand opacity-100' : 'text-fg-subtle opacity-0 hover:text-fg group-hover:opacity-100 focus:opacity-100'}`}
      >
        <Star size={14} fill={favourite ? 'currentColor' : 'none'} />
      </button>
    </div>
  );
});

export function TemplatePicker({ onPick, title, compact = false }: { onPick: (id: string) => void; title?: string; compact?: boolean }) {
  const favourites = useStudio((s) => s.favourites);
  const recents = useStudio((s) => s.recents);
  const toggleFavourite = useStudio((s) => s.toggleFavourite);
  const [category, setCategory] = useState<Category | 'All' | 'Favourites'>('All');
  const [collection, setCollection] = useState<Collection | 'all'>('all');
  const [query, setQuery] = useState('');
  const list = useMemo(() => {
    const base = templatesIn({ category: category === 'Favourites' ? 'All' : category, collection, query });
    return category === 'Favourites' ? base.filter((t) => favourites.includes(t.id)) : base;
  }, [category, collection, query, favourites]);
  const recentDefs = recents.map((id) => allTemplates().find((t) => t.id === id)).filter(Boolean).slice(0, 6) as TemplateDef[];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative w-64">
          <Search size={14} className="pointer-events-none absolute left-2.5 top-2.5 text-fg-subtle" />
          <TextInput aria-label="Search templates" placeholder="Search templates" value={query} onChange={(e) => setQuery(e.target.value)} className="pl-8" data-testid="template-search" />
        </div>
        <div className="flex flex-wrap gap-1" role="tablist" aria-label="Template category">
          {(['All', ...CATEGORIES, 'Favourites'] as const).map((c) => (
            <button key={c} role="tab" aria-selected={category === c} onClick={() => setCategory(c)} className={`h-8 rounded-md px-2.5 text-[12px] ${category === c ? 'bg-raised text-fg' : 'text-fg-muted hover:text-fg'}`}>
              {c === 'Favourites' && <Star size={11} className="-mt-0.5 mr-1 inline" />}
              {c}
            </button>
          ))}
        </div>
        <div className="ml-auto w-56">
          <Select aria-label="Collection" value={collection} onChange={setCollection} options={[{ value: 'all', label: 'All collections' }, ...COLLECTIONS.map((c) => ({ value: c.id, label: c.label }))]} />
        </div>
      </div>

      {!compact && recentDefs.length > 0 && category === 'All' && !query && (
        <section className="space-y-2">
          <h3 className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-fg-subtle">
            <Clock size={12} /> Recently used
          </h3>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
            {recentDefs.map((d) => (
              <TemplateCard key={d.id} def={d} title={title} onPick={onPick} favourite={favourites.includes(d.id)} onFavourite={toggleFavourite} width={220} />
            ))}
          </div>
        </section>
      )}

      {list.length === 0 ? (
        <p className="py-12 text-center text-fg-muted">{category === 'Favourites' ? 'No favourites yet. Star a template to pin it here.' : 'No templates match your search.'}</p>
      ) : (
        <div className={`grid gap-4 ${compact ? 'grid-cols-2 md:grid-cols-3 lg:grid-cols-4' : 'grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'}`} data-testid="template-grid">
          {list.map((d) => (
            <TemplateCard key={d.id} def={d} title={title} onPick={onPick} favourite={favourites.includes(d.id)} onFavourite={toggleFavourite} />
          ))}
        </div>
      )}
    </div>
  );
}

export function TemplatesView() {
  const newDoc = useStudio((s) => s.newDoc);
  const [title, setTitle] = useState('');
  return (
    <div className="mx-auto max-w-[1400px] space-y-6 p-8">
      <PageHeader
        title="Templates"
        description={`${allTemplates().length} templates across five categories. Previews render live; type a title to see it in every template.`}
        actions={<TextInput aria-label="Preview title" placeholder="Preview with your title…" value={title} onChange={(e) => setTitle(e.target.value)} className="w-72" />}
      />
      <TemplatePicker title={title} onPick={(id) => newDoc({ templateId: id, title: title.trim() || undefined })} />
    </div>
  );
}
