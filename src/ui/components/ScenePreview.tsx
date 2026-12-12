import { useEffect, useRef, useState } from 'react';
import type { Scene } from '../../core/types';
import { drawScene } from '../../render/draw';
import { useAssetVersion } from '../hooks';

/**
 * Lazily rendered scene thumbnail. Renders only when visible and through a shared queue (one per frame) so a
 * 40-template gallery never blocks the main thread.
 */
type Job = () => void;
const queue: Job[] = [];
let running = false;
function enqueue(job: Job) {
  queue.push(job);
  if (running) return;
  running = true;
  const step = () => {
    const start = performance.now();
    while (queue.length && performance.now() - start < 12) queue.shift()!();
    if (queue.length) requestAnimationFrame(step);
    else running = false;
  };
  requestAnimationFrame(step);
}

export function ScenePreview({ scene, width, className = '', label, eager = false }: { scene: Scene | (() => Scene); width: number; className?: string; label?: string; eager?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [visible, setVisible] = useState(eager);
  const v = useAssetVersion();

  useEffect(() => {
    if (eager || !ref.current) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setVisible(true), { rootMargin: '200px' });
    io.observe(ref.current);
    return () => io.disconnect();
  }, [eager]);

  useEffect(() => {
    if (!visible) return;
    let cancelled = false;
    enqueue(() => {
      const c = ref.current;
      if (cancelled || !c) return;
      const s = typeof scene === 'function' ? scene() : scene;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const scale = (width / s.w) * dpr;
      c.width = Math.round(s.w * scale);
      c.height = Math.round(s.h * scale);
      const ctx = c.getContext('2d');
      if (!ctx) return;
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      drawScene(ctx, s);
    });
    return () => {
      cancelled = true;
    };
  }, [scene, width, visible, v]);

  const s = typeof scene === 'function' ? null : scene;
  return (
    <canvas
      ref={ref}
      role="img"
      aria-label={label ?? 'Thumbnail preview'}
      className={`block h-auto w-full bg-[#0d0c11] ${className}`}
      style={s ? { aspectRatio: `${s.w} / ${s.h}` } : undefined}
    />
  );
}
