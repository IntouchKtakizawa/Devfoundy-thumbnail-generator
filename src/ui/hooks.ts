import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import type { ProjectDoc, Scene } from '../core/types';
import { composeScene } from '../engine/compose';
import { clearLayoutCache } from '../engine/title';
import { ensureFonts, onAssetsChange } from '../render/assets';
import { drawScene } from '../render/draw';
import { resetMeasureCache } from '../render/measure';

let assetVersion = 0;
const subs = new Set<() => void>();
onAssetsChange(() => {
  assetVersion++;
  subs.forEach((f) => f());
});
void ensureFonts().then(() => {
  // metrics measured before web fonts loaded are stale
  resetMeasureCache();
  clearLayoutCache();
  assetVersion++;
  subs.forEach((f) => f());
});

/** Re-render when fonts or images finish loading. */
export function useAssetVersion() {
  return useSyncExternalStore(
    (cb) => {
      subs.add(cb);
      return () => subs.delete(cb);
    },
    () => assetVersion,
  );
}

export function compose(doc: Pick<ProjectDoc, 'format' | 'source' | 'overrides' | 'userLayers' | 'order'>): Scene {
  return composeScene(doc, { draw: drawScene });
}

export function useScene(doc: ProjectDoc | null): Scene | null {
  const v = useAssetVersion();
  return useMemo(() => (doc ? compose(doc) : null), [doc, v]);
}

export function useDebounced<T>(value: T, ms: number): T {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}
