import { useMemo } from 'react';
import type { ProjectDoc } from '../../core/types';
import { useStudio } from '../../store/studio';
import { ScenePreview } from '../components/ScenePreview';
import { compose } from '../hooks';

export const VARIANT_LABELS = ['Primary', 'Hierarchy', 'Keyword & type', 'Composition', 'Remix'];

/** The primary composition plus four alternatives from the same template. */
export function variationDocs(doc: ProjectDoc): ProjectDoc[] {
  return [0, 1, 2, 3, 4].map((v) => ({ ...doc, source: { ...doc.source, variant: v, accent: v === doc.source.variant ? doc.source.accent : undefined } }));
}

export function Variations({ doc, selected, onToggle }: { doc: ProjectDoc; selected: Set<number>; onToggle: (v: number) => void }) {
  const setSource = useStudio((s) => s.setSource);
  // Variations depend on content + template + format, not on per-layer tweaks.
  const key = JSON.stringify([doc.source.templateId, doc.source.title, doc.source.subtitle, doc.source.label, doc.source.keywords, doc.source.seed, doc.source.font, doc.source.background, doc.source.logoPosition, doc.source.logoVariant, doc.source.logoSize, doc.format]);
  const docs = useMemo(() => variationDocs({ ...doc, overrides: {}, order: [] }), [key]); // eslint-disable-line react-hooks/exhaustive-deps
  const scenes = useMemo(() => docs.map((d) => () => compose(d)), [docs]);
  return (
    <div className="flex gap-2 overflow-x-auto" data-testid="variations">
      {scenes.map((sc, v) => {
        const active = doc.source.variant === v;
        return (
          <div key={v} className={`relative shrink-0 rounded-md border p-1 transition-colors ${active ? 'border-brand' : 'border-line hover:border-line-strong'}`} style={{ width: doc.format.w >= doc.format.h ? 150 : 84 }}>
            <button className="block w-full" onClick={() => setSource({ variant: v, accent: undefined })} aria-label={`Use variation ${v + 1}: ${VARIANT_LABELS[v]}`} data-testid={`variation-${v}`}>
              <div style={{ aspectRatio: `${doc.format.w} / ${doc.format.h}` }} className="overflow-hidden rounded-[3px]">
                <ScenePreview scene={sc} width={150} label={`Variation ${v + 1}`} />
              </div>
              <span className={`mt-1 block truncate text-left text-[11px] ${active ? 'text-fg' : 'text-fg-subtle'}`}>{VARIANT_LABELS[v]}</span>
            </button>
            <input
              type="checkbox"
              aria-label={`Select variation ${v + 1} for bulk export`}
              checked={selected.has(v)}
              onChange={() => onToggle(v)}
              className="absolute right-2 top-2 h-3.5 w-3.5 accent-[#fb633e]"
            />
          </div>
        );
      })}
    </div>
  );
}
