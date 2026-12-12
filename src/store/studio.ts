/** Application state. Every document mutation goes through `commit`, which enforces logo protection and records history. */
import { create } from 'zustand';
import type { Format, Layer, LayerOverride, LogoPosition, ProjectDoc, SourceInput } from '../core/types';
import { FORMATS, uid } from '../core/util';
import { composeScene } from '../engine/compose';
import { drawScene, renderToCanvas } from '../render/draw';
import { guardLogoPatch, LOGO_ID, nearestCorner } from '../engine/logo';
import { DEFAULT_TEMPLATE_ID, getTemplate, hasTemplate } from '../templates/registry';
import { kv, projects } from '../lib/db';
import { DEFAULT_EXPORT } from '../brand/tokens';
import type { ImageFormat } from '../export/exporter';

export type View = 'home' | 'create' | 'templates' | 'projects' | 'batch' | 'brand' | 'history' | 'settings';

export interface Toast {
  id: string;
  kind: 'info' | 'success' | 'error';
  message: string;
}

export interface Settings {
  theme: 'dark' | 'light';
  defaultFormat: Format['id'];
  exportFormat: ImageFormat;
  exportQuality: number;
  exportScale: number;
  youtubeSafe: boolean;
  autosave: boolean;
}

const DEFAULT_SETTINGS: Settings = {
  theme: 'dark',
  defaultFormat: 'yt',
  exportFormat: DEFAULT_EXPORT.format,
  exportQuality: DEFAULT_EXPORT.quality,
  exportScale: DEFAULT_EXPORT.scale,
  youtubeSafe: DEFAULT_EXPORT.youtubeSafe,
  autosave: true,
};

const HISTORY_LIMIT = 80;

interface State {
  view: View;
  doc: ProjectDoc | null;
  past: ProjectDoc[];
  future: ProjectDoc[];
  selectedId: string | null;
  toasts: Toast[];
  settings: Settings;
  favourites: string[];
  recents: string[];
  lastCoalesce: { key: string; at: number } | null;
  saving: 'idle' | 'saving' | 'saved' | 'error';
  hydrated: boolean;
  /** Id of the last autosaved project, offered for recovery on the home screen. */
  recoverId: string | null;

  setView: (v: View) => void;
  toast: (kind: Toast['kind'], message: string) => void;
  dismissToast: (id: string) => void;
  hydrate: () => Promise<void>;
  updateSettings: (p: Partial<Settings>) => void;
  toggleFavourite: (templateId: string) => void;

  newDoc: (input: Partial<SourceInput> & { format?: Format; name?: string }) => ProjectDoc;
  openDoc: (doc: ProjectDoc) => void;
  closeDoc: () => void;
  setSource: (patch: Partial<SourceInput>, coalesceKey?: string) => void;
  setFormat: (f: Format) => void;
  setTemplate: (templateId: string) => void;
  rename: (name: string) => void;
  select: (id: string | null) => void;
  updateLayer: (id: string, patch: Record<string, unknown>, coalesceKey?: string) => boolean;
  deleteLayer: (id: string) => boolean;
  duplicateLayer: (id: string) => void;
  addLayer: (layer: Layer, placement?: 'top' | 'back') => void;
  reorder: (id: string, dir: 'up' | 'down' | 'top' | 'bottom') => void;
  resetLayer: (id: string) => void;
  undo: () => void;
  redo: () => void;
  saveNow: () => Promise<void>;
}

export function makeDoc(input: Partial<SourceInput> & { format?: Format; name?: string }): ProjectDoc {
  const templateId = input.templateId && hasTemplate(input.templateId) ? input.templateId : DEFAULT_TEMPLATE_ID;
  const def = getTemplate(templateId);
  const now = Date.now();
  const title = input.title ?? def.sample;
  return {
    id: uid('proj'),
    name: input.name ?? (title || 'Untitled thumbnail'),
    createdAt: now,
    updatedAt: now,
    format: input.format ?? FORMATS[0],
    source: {
      templateId: def.id,
      title,
      subtitle: input.subtitle ?? '',
      label: input.label ?? '',
      keywords: input.keywords ?? [],
      seed: input.seed ?? Math.floor(Math.random() * 1e9),
      variant: input.variant ?? 0,
      accent: input.accent,
      background: input.background,
      font: input.font,
      logoPosition: input.logoPosition,
      logoVariant: input.logoVariant,
      logoSize: input.logoSize,
    },
    overrides: {},
    userLayers: [],
    order: [],
    version: 1,
  };
}

/** Pure reducer pieces (exported for unit tests). */
export const ops = {
  updateLayer(doc: ProjectDoc, id: string, patch: Record<string, unknown>): { doc: ProjectDoc } | { error: string } {
    if (id === LOGO_ID) {
      const g = guardLogoPatch(patch);
      if (!g.ok) return { error: g.reason };
      // Drag on the logo snaps to the nearest approved corner; size changes map to the size ratio.
      const scene = composeScene(doc);
      const logo = scene.layers.find((l) => l.id === LOGO_ID)!;
      const src: Partial<SourceInput> = {};
      if ('position' in patch) src.logoPosition = patch.position as LogoPosition;
      if ('variant' in patch) src.logoVariant = patch.variant as SourceInput['logoVariant'];
      if ('sizeRatio' in patch) src.logoSize = Number(patch.sizeRatio);
      if ('x' in patch || 'y' in patch) {
        const x = Number(patch.x ?? logo.x);
        const y = Number(patch.y ?? logo.y);
        src.logoPosition = nearestCorner(x, y, logo.w, logo.h, doc.format.w, doc.format.h);
      }
      if ('w' in patch && !('sizeRatio' in patch) && logo.type === 'logo') {
        src.logoSize = logo.sizeRatio * (Number(patch.w) / logo.w);
      }
      return { doc: { ...doc, source: { ...doc.source, ...src } } };
    }
    const user = doc.userLayers.findIndex((l) => l.id === id);
    if (user >= 0) {
      const userLayers = doc.userLayers.slice();
      userLayers[user] = { ...userLayers[user], ...patch, id, type: userLayers[user].type } as Layer;
      return { doc: { ...doc, userLayers } };
    }
    // template layer: route source-backed text into the source
    if ('text' in patch && (id === 'title' || id === 'subtitle' || id === 'label')) {
      const { text, ...rest } = patch;
      const next = { ...doc, source: { ...doc.source, [id]: String(text) } };
      return Object.keys(rest).length ? ops.updateLayer(next, id, rest) : { doc: next };
    }
    const prev = doc.overrides[id] ?? {};
    return { doc: { ...doc, overrides: { ...doc.overrides, [id]: { ...prev, ...(patch as LayerOverride) } } } };
  },
  deleteLayer(doc: ProjectDoc, id: string): { doc: ProjectDoc } | { error: string } {
    if (id === LOGO_ID) return { error: 'The DevFoundy logo is protected and cannot be deleted.' };
    if (doc.userLayers.some((l) => l.id === id)) return { doc: { ...doc, userLayers: doc.userLayers.filter((l) => l.id !== id), order: doc.order.filter((o) => o !== id) } };
    return { doc: { ...doc, overrides: { ...doc.overrides, [id]: { ...(doc.overrides[id] ?? {}), deleted: true } } } };
  },
  reorder(doc: ProjectDoc, id: string, dir: 'up' | 'down' | 'top' | 'bottom'): ProjectDoc {
    if (id === LOGO_ID) return doc;
    const ids = composeScene(doc).layers.filter((l) => l.id !== LOGO_ID).map((l) => l.id);
    const i = ids.indexOf(id);
    if (i < 0) return doc;
    ids.splice(i, 1);
    const j = dir === 'up' ? Math.min(ids.length, i + 1) : dir === 'down' ? Math.max(0, i - 1) : dir === 'top' ? ids.length : 0;
    ids.splice(j, 0, id);
    return { ...doc, order: ids };
  },
};

let saveTimer: ReturnType<typeof setTimeout> | undefined;

const VIEWS: View[] = ['home', 'create', 'templates', 'projects', 'batch', 'brand', 'history', 'settings'];
/** Initial view from the URL hash, read once at startup so deep links survive StrictMode's double effects. */
function initialView(): View {
  if (typeof location === 'undefined') return 'home';
  const h = location.hash.replace('#/', '') as View;
  return VIEWS.includes(h) ? h : 'home';
}

/** Keep the URL hash in step with the view (written here, not in an effect, so it cannot race the hash listener). */
function syncHash(view: View) {
  if (typeof location !== 'undefined' && location.hash !== `#/${view}`) history.replaceState(null, '', `#/${view}`);
}

export const useStudio = create<State>((set, get) => {
  /** Record history and apply a new doc. Coalesces rapid edits (typing, dragging sliders) into one undo step. */
  const commit = (next: ProjectDoc, coalesceKey?: string) => {
    const { doc, past, lastCoalesce } = get();
    if (!doc) return;
    const now = Date.now();
    const coalesce = coalesceKey && lastCoalesce && lastCoalesce.key === coalesceKey && now - lastCoalesce.at < 1200;
    const stamped = { ...next, updatedAt: now };
    set({
      doc: stamped,
      past: coalesce ? past : [...past.slice(-HISTORY_LIMIT + 1), doc],
      future: [],
      lastCoalesce: coalesceKey ? { key: coalesceKey, at: now } : null,
    });
    scheduleSave();
  };

  const scheduleSave = () => {
    if (!get().settings.autosave) return;
    if (saveTimer) clearTimeout(saveTimer);
    set({ saving: 'saving' });
    saveTimer = setTimeout(() => void get().saveNow(), 700);
  };

  return {
    view: initialView(),
    doc: null,
    past: [],
    future: [],
    selectedId: null,
    toasts: [],
    settings: DEFAULT_SETTINGS,
    favourites: [],
    recents: [],
    lastCoalesce: null,
    saving: 'idle',
    hydrated: false,
    recoverId: null,

    setView: (view) => {
      syncHash(view);
      set({ view });
    },
    toast: (kind, message) => {
      const id = uid('t');
      set({ toasts: [...get().toasts.slice(-3), { id, kind, message }] });
      setTimeout(() => get().dismissToast(id), kind === 'error' ? 6500 : 3200);
    },
    dismissToast: (id) => set({ toasts: get().toasts.filter((t) => t.id !== id) }),
    hydrate: async () => {
      try {
        const [settings, favourites, recents, autosaveId] = await Promise.all([
          kv.get<Partial<Settings>>('settings', {}),
          kv.get<string[]>('favourites', []),
          kv.get<string[]>('recents', []),
          kv.get<string | null>('autosave', null),
        ]);
        set({ settings: { ...DEFAULT_SETTINGS, ...settings }, favourites, recents, hydrated: true, recoverId: autosaveId });
      } catch {
        set({ hydrated: true });
      }
    },
    updateSettings: (p) => {
      const settings = { ...get().settings, ...p };
      set({ settings });
      void kv.set('settings', settings);
    },
    toggleFavourite: (templateId) => {
      const f = get().favourites;
      const favourites = f.includes(templateId) ? f.filter((x) => x !== templateId) : [...f, templateId];
      set({ favourites });
      void kv.set('favourites', favourites);
    },

    newDoc: (input) => {
      const format = input.format ?? FORMATS.find((f) => f.id === get().settings.defaultFormat) ?? FORMATS[0];
      const doc = makeDoc({ ...input, format });
      const recents = [doc.source.templateId, ...get().recents.filter((r) => r !== doc.source.templateId)].slice(0, 12);
      syncHash('create');
      set({ doc, past: [], future: [], selectedId: null, view: 'create', recents, lastCoalesce: null });
      void kv.set('recents', recents);
      scheduleSave();
      return doc;
    },
    openDoc: (doc) => {
      const fixed = hasTemplate(doc.source.templateId) ? doc : { ...doc, source: { ...doc.source, templateId: DEFAULT_TEMPLATE_ID } };
      syncHash('create');
      set({ doc: fixed, past: [], future: [], selectedId: null, view: 'create', lastCoalesce: null });
    },
    closeDoc: () => set({ doc: null, past: [], future: [], selectedId: null }),
    setSource: (patch, coalesceKey) => {
      const d = get().doc;
      if (!d) return;
      commit({ ...d, source: { ...d.source, ...patch } }, coalesceKey);
    },
    setFormat: (format) => {
      const d = get().doc;
      if (!d) return;
      // Templates recompose for the new aspect; manual geometry overrides and user layers are rescaled proportionally.
      const sx = format.w / d.format.w;
      const sy = format.h / d.format.h;
      const scaleGeo = <T extends object>(o: T): T => {
        const r = { ...o } as Record<string, unknown>;
        if (typeof r.x === 'number') r.x = (r.x as number) * sx;
        if (typeof r.y === 'number') r.y = (r.y as number) * sy;
        if (typeof r.w === 'number') r.w = (r.w as number) * sx;
        if (typeof r.h === 'number') r.h = (r.h as number) * sy;
        return r as unknown as T;
      };
      const overrides: ProjectDoc['overrides'] = {};
      for (const [k, v] of Object.entries(d.overrides)) overrides[k] = scaleGeo(v);
      commit({ ...d, format, overrides, userLayers: d.userLayers.map((l) => scaleGeo(l)) });
    },
    setTemplate: (templateId) => {
      const d = get().doc;
      if (!d) return;
      const recents = [templateId, ...get().recents.filter((r) => r !== templateId)].slice(0, 12);
      set({ recents, selectedId: null });
      void kv.set('recents', recents);
      // Template-specific overrides and ordering belong to the old template; user layers are kept.
      commit({ ...d, source: { ...d.source, templateId, variant: 0, accent: undefined }, overrides: {}, order: [] });
    },
    rename: (name) => {
      const d = get().doc;
      if (!d) return;
      commit({ ...d, name: name.trim() || 'Untitled thumbnail' }, 'rename');
    },
    select: (selectedId) => set({ selectedId }),
    updateLayer: (id, patch, coalesceKey) => {
      const d = get().doc;
      if (!d) return false;
      const r = ops.updateLayer(d, id, patch);
      if ('error' in r) {
        get().toast('error', r.error);
        return false;
      }
      commit(r.doc, coalesceKey ? `${coalesceKey}:${id}` : undefined);
      return true;
    },
    deleteLayer: (id) => {
      const d = get().doc;
      if (!d) return false;
      const r = ops.deleteLayer(d, id);
      if ('error' in r) {
        get().toast('error', r.error);
        return false;
      }
      commit(r.doc);
      if (get().selectedId === id) set({ selectedId: null });
      return true;
    },
    duplicateLayer: (id) => {
      const d = get().doc;
      if (!d) return;
      if (id === LOGO_ID) {
        get().toast('error', 'The DevFoundy logo cannot be duplicated: exactly one logo is allowed.');
        return;
      }
      const src = composeScene(d).layers.find((l) => l.id === id);
      if (!src) return;
      const copy = { ...src, id: uid('layer'), name: `${src.name} copy`, origin: 'user', x: src.x + 24, y: src.y + 24 } as Layer;
      if (copy.type === 'text' && copy.role === 'title') copy.role = 'label';
      commit({ ...d, userLayers: [...d.userLayers, copy] });
      set({ selectedId: copy.id });
    },
    addLayer: (layer, placement = 'top') => {
      const d = get().doc;
      if (!d || layer.type === 'logo') return;
      let next: ProjectDoc = { ...d, userLayers: [...d.userLayers, { ...layer, origin: 'user' }] };
      if (placement === 'back') {
        // directly above the template background layers
        const ids = composeScene(d).layers.filter((l) => l.id !== LOGO_ID);
        let at = 0;
        while (at < ids.length && ids[at].role === 'background') at++;
        const order = ids.map((l) => l.id);
        order.splice(at, 0, layer.id);
        next = { ...next, order };
      }
      commit(next);
      set({ selectedId: layer.id });
    },
    reorder: (id, dir) => {
      const d = get().doc;
      if (!d) return;
      if (id === LOGO_ID) {
        get().toast('info', 'The DevFoundy logo always stays on top.');
        return;
      }
      commit(ops.reorder(d, id, dir));
    },
    resetLayer: (id) => {
      const d = get().doc;
      if (!d || !d.overrides[id]) return;
      const overrides = { ...d.overrides };
      delete overrides[id];
      commit({ ...d, overrides });
    },
    undo: () => {
      const { doc, past, future } = get();
      if (!doc || !past.length) return;
      set({ doc: past[past.length - 1], past: past.slice(0, -1), future: [doc, ...future], lastCoalesce: null });
      scheduleSave();
    },
    redo: () => {
      const { doc, past, future } = get();
      if (!doc || !future.length) return;
      set({ doc: future[0], past: [...past, doc], future: future.slice(1), lastCoalesce: null });
      scheduleSave();
    },
    saveNow: async () => {
      const d = get().doc;
      if (!d) return;
      try {
        let thumbnail = d.thumbnail;
        try {
          const scene = composeScene(d, { draw: drawScene });
          const c = renderToCanvas(scene, Math.min(1, 360 / scene.w));
          thumbnail = c.toDataURL('image/jpeg', 0.8);
        } catch {
          /* thumbnails are optional (e.g. no canvas in tests) */
        }
        await projects.put({ ...d, thumbnail });
        await kv.set('autosave', d.id);
        if (get().doc?.id === d.id) set({ saving: 'saved' });
      } catch (e) {
        set({ saving: 'error' });
        get().toast('error', `Autosave failed: ${(e as Error).message}`);
      }
    },
  };
});
