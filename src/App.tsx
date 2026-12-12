import { CheckCircle2, FolderOpen, History, Home as HomeIcon, Info, LayoutTemplate, ListPlus, Palette, PenTool, Settings, XCircle } from 'lucide-react';
import { useEffect } from 'react';
import { LOGO_ID } from './engine/logo';
import { useStudio, type View } from './store/studio';
import { Editor } from './ui/views/Editor';
import { Home } from './ui/views/Home';
import { BatchView } from './ui/views/Batch';
import { ProjectsView } from './ui/views/Projects';
import { TemplatesView } from './ui/views/Templates';
import { BrandKitView, HistoryView, SettingsView } from './ui/views/Misc';
import { compose } from './ui/hooks';

const NAV: { id: View; label: string; icon: typeof HomeIcon }[] = [
  { id: 'home', label: 'Home', icon: HomeIcon },
  { id: 'create', label: 'Create thumbnail', icon: PenTool },
  { id: 'templates', label: 'Templates', icon: LayoutTemplate },
  { id: 'batch', label: 'Batch generate', icon: ListPlus },
  { id: 'projects', label: 'My projects', icon: FolderOpen },
  { id: 'brand', label: 'Brand kit', icon: Palette },
  { id: 'history', label: 'Export history', icon: History },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const HASH_VIEWS = new Set(NAV.map((n) => n.id));

export default function App() {
  const view = useStudio((s) => s.view);
  const setView = useStudio((s) => s.setView);
  const theme = useStudio((s) => s.settings.theme);
  const hydrate = useStudio((s) => s.hydrate);

  useEffect(() => {
    void hydrate();
    const fromHash = () => {
      const h = location.hash.replace('#/', '') as View;
      if (HASH_VIEWS.has(h)) setView(h);
    };
    fromHash();
    window.addEventListener('hashchange', fromHash);
    return () => window.removeEventListener('hashchange', fromHash);
  }, [hydrate, setView]);

  useEffect(() => {
    if (location.hash !== `#/${view}`) history.replaceState(null, '', `#/${view}`);
  }, [view]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  useShortcuts();

  return (
    <div className="flex h-full">
      <nav className="flex w-[212px] shrink-0 flex-col border-r border-line bg-panel" aria-label="Main">
        <div className="flex h-12 items-center gap-2.5 border-b border-line px-4">
          <img src="/brand/mark.svg" alt="" className="h-6 w-6" />
          <div className="leading-tight">
            <div className="text-[14px] font-extrabold tracking-[-0.04em]">
              DevFoundy<span className="text-brand">.</span>
            </div>
            <div className="font-mono text-[9px] uppercase tracking-[0.22em] text-fg-subtle">Thumbnail Studio</div>
          </div>
        </div>
        <ul className="flex-1 space-y-px p-2">
          {NAV.map(({ id, label, icon: Icon }) => (
            <li key={id}>
              <button
                onClick={() => setView(id)}
                aria-current={view === id ? 'page' : undefined}
                className={`flex h-8 w-full items-center gap-2.5 rounded-md px-2.5 text-[13px] transition-colors ${view === id ? 'bg-raised font-medium text-fg' : 'text-fg-muted hover:bg-raised/60 hover:text-fg'}`}
                data-testid={`nav-${id}`}
              >
                <Icon size={15} className={view === id ? 'text-brand' : ''} />
                {label}
              </button>
            </li>
          ))}
        </ul>
        <div className="border-t border-line px-4 py-3 text-[11px] leading-relaxed text-fg-subtle">Local-first · no account · projects stay in this browser</div>
      </nav>
      <div className="min-w-0 flex-1 overflow-hidden">
        <div className={view === 'create' ? 'h-full' : 'h-full overflow-y-auto'}>
          {view === 'home' && <Home />}
          {view === 'create' && <Editor />}
          {view === 'templates' && <TemplatesView />}
          {view === 'batch' && <BatchView />}
          {view === 'projects' && <ProjectsView />}
          {view === 'brand' && <BrandKitView />}
          {view === 'history' && <HistoryView />}
          {view === 'settings' && <SettingsView />}
        </div>
      </div>
      <Toasts />
    </div>
  );
}

function Toasts() {
  const toasts = useStudio((s) => s.toasts);
  const dismiss = useStudio((s) => s.dismissToast);
  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-[60] flex w-[360px] flex-col gap-2" aria-live="polite" role="status">
      {toasts.map((t) => (
        <div key={t.id} className="anim-in pointer-events-auto flex items-start gap-2 rounded-md border border-line-strong bg-raised px-3 py-2.5 text-[13px] shadow-xl" data-testid={`toast-${t.kind}`}>
          {t.kind === 'success' ? <CheckCircle2 size={15} className="mt-px shrink-0 text-[#7fd1b9]" /> : t.kind === 'error' ? <XCircle size={15} className="mt-px shrink-0 text-[#ff6b6b]" /> : <Info size={15} className="mt-px shrink-0 text-blue-light" />}
          <span className="flex-1">{t.message}</span>
          <button className="text-fg-subtle hover:text-fg" aria-label="Dismiss" onClick={() => dismiss(t.id)}>
            ×
          </button>
        </div>
      ))}
    </div>
  );
}

function useShortcuts() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const s = useStudio.getState();
      const target = e.target as HTMLElement;
      const typing = target.closest('input, textarea, select, [contenteditable="true"]');
      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.key.toLowerCase() === 's') {
        e.preventDefault();
        if (s.doc) void s.saveNow().then(() => s.toast('success', 'Project saved'));
        return;
      }
      if (s.view !== 'create' || !s.doc) return;
      if (mod && e.key.toLowerCase() === 'e') {
        e.preventDefault();
        window.dispatchEvent(new CustomEvent('df:export'));
        return;
      }
      if (typing) return;
      if (mod && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) s.redo();
        else s.undo();
      } else if (mod && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        s.redo();
      } else if (mod && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        if (s.selectedId) s.duplicateLayer(s.selectedId);
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && s.selectedId) {
        e.preventDefault();
        s.deleteLayer(s.selectedId);
      } else if (e.key === 'Escape') {
        s.select(null);
      } else if (e.key.startsWith('Arrow') && s.selectedId && s.selectedId !== LOGO_ID) {
        e.preventDefault();
        const step = e.shiftKey ? 10 : 1;
        const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
        const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;
        const layer = compose(s.doc).layers.find((l) => l.id === s.selectedId);
        if (layer && !layer.locked) s.updateLayer(layer.id, { x: layer.x + dx, y: layer.y + dy }, 'nudge');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}
