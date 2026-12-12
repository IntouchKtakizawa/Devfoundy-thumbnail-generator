import { ArrowDown, ArrowUp, Eye, EyeOff, Image, Lock, Shapes, ShieldCheck, Square, Type, Unlock, Sparkles } from 'lucide-react';
import type { Layer, Scene } from '../../core/types';
import { LOGO_ID } from '../../engine/logo';
import { useStudio } from '../../store/studio';

const ICON: Record<Layer['type'], typeof Type> = {
  text: Type,
  rect: Square,
  ellipse: Square,
  poly: Shapes,
  image: Image,
  pattern: Sparkles,
  logo: ShieldCheck,
};

export function LayersPanel({ scene }: { scene: Scene }) {
  const selectedId = useStudio((s) => s.selectedId);
  const select = useStudio((s) => s.select);
  const updateLayer = useStudio((s) => s.updateLayer);
  const reorder = useStudio((s) => s.reorder);
  const layers = [...scene.layers].reverse();
  return (
    <ul className="space-y-px" aria-label="Layers">
      {layers.map((l) => {
        const Icon = ICON[l.type];
        const isLogo = l.id === LOGO_ID;
        const active = selectedId === l.id;
        return (
          <li key={l.id}>
            <div
              role="button"
              tabIndex={0}
              aria-pressed={active}
              onClick={() => select(l.id)}
              onKeyDown={(e) => e.key === 'Enter' && select(l.id)}
              className={`group flex h-8 cursor-pointer items-center gap-2 rounded-md px-2 text-[12px] ${active ? 'bg-raised text-fg' : 'text-fg-muted hover:bg-raised/60 hover:text-fg'} ${!l.visible ? 'opacity-50' : ''}`}
              data-testid={`layer-${l.id}`}
            >
              <Icon size={13} className={isLogo ? 'text-brand' : 'shrink-0'} />
              <span className="min-w-0 flex-1 truncate">{l.name}</span>
              {l.origin === 'user' && <span className="rounded bg-sunken px-1 text-[10px] text-fg-subtle">added</span>}
              {isLogo ? (
                <span className="text-[10px] font-medium uppercase tracking-wider text-brand">Protected</span>
              ) : (
                <span className="flex items-center opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
                  <button aria-label="Move layer up" className="p-1 hover:text-fg" onClick={(e) => (e.stopPropagation(), reorder(l.id, 'up'))}>
                    <ArrowUp size={12} />
                  </button>
                  <button aria-label="Move layer down" className="p-1 hover:text-fg" onClick={(e) => (e.stopPropagation(), reorder(l.id, 'down'))}>
                    <ArrowDown size={12} />
                  </button>
                  <button aria-label={l.locked ? 'Unlock layer' : 'Lock layer'} className="p-1 hover:text-fg" onClick={(e) => (e.stopPropagation(), updateLayer(l.id, { locked: !l.locked }))}>
                    {l.locked ? <Lock size={12} /> : <Unlock size={12} />}
                  </button>
                  <button aria-label={l.visible ? 'Hide layer' : 'Show layer'} className="p-1 hover:text-fg" onClick={(e) => (e.stopPropagation(), updateLayer(l.id, { visible: !l.visible }))}>
                    {l.visible ? <Eye size={12} /> : <EyeOff size={12} />}
                  </button>
                </span>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
