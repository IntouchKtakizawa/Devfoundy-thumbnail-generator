import Konva from 'konva';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Group, Layer as KLayer, Line, Rect, Shape, Stage, Transformer } from 'react-konva';
import type { Layer, Scene } from '../../core/types';
import { safeArea } from '../../core/util';
import { LOGO_ID } from '../../engine/logo';
import { drawLayer } from '../../render/draw';
import { useStudio } from '../../store/studio';

const SNAP = 6;

interface Props {
  scene: Scene;
  zoom: number | 'fit';
  onFitScale: (s: number) => void;
  showSafe: boolean;
}

export function EditorCanvas({ scene, zoom, onFitScale, showSafe }: Props) {
  const wrap = useRef<HTMLDivElement>(null);
  const trRef = useRef<Konva.Transformer>(null);
  const stageRef = useRef<Konva.Stage>(null);
  const [box, setBox] = useState({ w: 800, h: 500 });
  const [guides, setGuides] = useState<{ v: number[]; h: number[] }>({ v: [], h: [] });
  const selectedId = useStudio((s) => s.selectedId);
  const select = useStudio((s) => s.select);
  const updateLayer = useStudio((s) => s.updateLayer);

  useEffect(() => {
    if (!wrap.current) return;
    const ro = new ResizeObserver(([e]) => setBox({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(wrap.current);
    return () => ro.disconnect();
  }, []);

  const fitScale = Math.max(0.05, Math.min((box.w - 64) / scene.w, (box.h - 64) / scene.h));
  useEffect(() => onFitScale(fitScale), [fitScale, onFitScale]);
  const scale = zoom === 'fit' ? fitScale : zoom;
  const stageW = Math.max(box.w, scene.w * scale + 64);
  const stageH = Math.max(box.h, scene.h * scale + 64);
  const ox = (stageW - scene.w * scale) / 2;
  const oy = (stageH - scene.h * scale) / 2;

  const selected = scene.layers.find((l) => l.id === selectedId) ?? null;

  useEffect(() => {
    const tr = trRef.current;
    const stage = stageRef.current;
    if (!tr || !stage) return;
    const node = selected && !(selected.locked && selected.id !== LOGO_ID) ? stage.findOne(`#${CSS.escape(selected.id)}`) : null;
    tr.nodes(node ? [node] : []);
    tr.getLayer()?.batchDraw();
  }, [selected, scene]);

  const snapTargets = useMemo(() => {
    const sa = safeArea(scene.w, scene.h);
    const v = [0, scene.w / 2, scene.w, sa.left, scene.w - sa.right];
    const h = [0, scene.h / 2, scene.h, sa.top, scene.h - sa.bottom];
    for (const l of scene.layers) {
      if (l.id === selectedId || l.role === 'background' || !l.visible) continue;
      v.push(l.x, l.x + l.w / 2, l.x + l.w);
      h.push(l.y, l.y + l.h / 2, l.y + l.h);
    }
    return { v, h };
  }, [scene, selectedId]);

  const onDragMove = (l: Layer, node: Konva.Node) => {
    // node position is the layer centre (offset = half size)
    let x = node.x() - l.w / 2;
    let y = node.y() - l.h / 2;
    const gv: number[] = [];
    const gh: number[] = [];
    const tol = SNAP / scale;
    for (const [edge, off] of [
      [x, 0],
      [x + l.w / 2, l.w / 2],
      [x + l.w, l.w],
    ] as const) {
      const t = snapTargets.v.find((v) => Math.abs(v - edge) < tol);
      if (t !== undefined) {
        x = t - off;
        gv.push(t);
        break;
      }
    }
    for (const [edge, off] of [
      [y, 0],
      [y + l.h / 2, l.h / 2],
      [y + l.h, l.h],
    ] as const) {
      const t = snapTargets.h.find((v) => Math.abs(v - edge) < tol);
      if (t !== undefined) {
        y = t - off;
        gh.push(t);
        break;
      }
    }
    node.position({ x: x + l.w / 2, y: y + l.h / 2 });
    setGuides({ v: gv, h: gh });
  };

  const commitTransform = (l: Layer, node: Konva.Node) => {
    const sx = node.scaleX();
    const sy = node.scaleY();
    const w = Math.max(8, l.w * sx);
    const h = Math.max(8, l.h * sy);
    node.scale({ x: 1, y: 1 });
    const cx = node.x();
    const cy = node.y();
    const patch: Record<string, unknown> = { x: Math.round(cx - w / 2), y: Math.round(cy - h / 2) };
    if (sx !== 1 || sy !== 1) {
      patch.w = Math.round(w);
      patch.h = Math.round(h);
    }
    if (l.id !== LOGO_ID && node.rotation() !== l.rotation) patch.rotation = Math.round(node.rotation() * 10) / 10;
    updateLayer(l.id, patch);
    setGuides({ v: [], h: [] });
  };

  return (
    <div ref={wrap} className="relative h-full w-full overflow-auto bg-stage" data-testid="editor-stage">
      <Stage
        ref={stageRef}
        width={stageW}
        height={stageH}
        onMouseDown={(e) => {
          if (e.target === e.target.getStage() || e.target.name() === 'artboard-bg') select(null);
        }}
      >
        <KLayer>
          <Rect name="artboard-bg" x={ox} y={oy} width={scene.w * scale} height={scene.h * scale} fill="#000" shadowColor="#000" shadowBlur={30} shadowOpacity={0.45} />
          <GroupedScene
            scene={scene}
            scale={scale}
            ox={ox}
            oy={oy}
            selectedId={selectedId}
            onSelect={select}
            onDragMove={onDragMove}
            onCommit={commitTransform}
          />
          {showSafe && <SafeOverlay scene={scene} scale={scale} ox={ox} oy={oy} />}
          {guides.v.map((v) => (
            <Line key={`v${v}`} points={[ox + v * scale, oy, ox + v * scale, oy + scene.h * scale]} stroke="#fb633e" strokeWidth={1} dash={[4, 4]} listening={false} />
          ))}
          {guides.h.map((h) => (
            <Line key={`h${h}`} points={[ox, oy + h * scale, ox + scene.w * scale, oy + h * scale]} stroke="#fb633e" strokeWidth={1} dash={[4, 4]} listening={false} />
          ))}
          <Transformer
            ref={trRef}
            rotateEnabled={selected?.id !== LOGO_ID}
            keepRatio={selected?.id === LOGO_ID || selected?.type === 'image'}
            enabledAnchors={selected?.id === LOGO_ID ? ['top-left', 'top-right', 'bottom-left', 'bottom-right'] : undefined}
            borderStroke="#fb633e"
            anchorStroke="#fb633e"
            anchorFill="#fff"
            anchorSize={8}
            anchorCornerRadius={2}
            rotationSnaps={[0, 45, 90, 135, 180, 225, 270, 315]}
            boundBoxFunc={(oldB, newB) => (newB.width < 6 || newB.height < 6 ? oldB : newB)}
          />
        </KLayer>
      </Stage>
    </div>
  );
}

function GroupedScene({
  scene,
  scale,
  ox,
  oy,
  selectedId,
  onSelect,
  onDragMove,
  onCommit,
}: {
  scene: Scene;
  scale: number;
  ox: number;
  oy: number;
  selectedId: string | null;
  onSelect: (id: string) => void;
  onDragMove: (l: Layer, n: Konva.Node) => void;
  onCommit: (l: Layer, n: Konva.Node) => void;
}) {
  return (
    <KonvaGroup x={ox} y={oy} scale={scale} w={scene.w} h={scene.h}>
      {scene.layers.map((l) =>
        l.visible ? (
          <Shape
            key={l.id}
            id={l.id}
            x={l.x + l.w / 2}
            y={l.y + l.h / 2}
            offsetX={l.w / 2}
            offsetY={l.h / 2}
            width={l.w}
            height={l.h}
            rotation={l.rotation}
            draggable={!l.locked || l.id === LOGO_ID}
            listening={l.role !== 'background' || selectedId === l.id}
            perfectDrawEnabled={false}
            sceneFunc={(ctx) => drawLayer(ctx._context, l, scene)}
            hitFunc={(ctx, shape) => {
              ctx.beginPath();
              ctx.rect(0, 0, l.w, l.h);
              ctx.closePath();
              ctx.fillStrokeShape(shape);
            }}
            onMouseDown={() => onSelect(l.id)}
            onTap={() => onSelect(l.id)}
            onDragStart={() => onSelect(l.id)}
            onDragMove={(e) => onDragMove(l, e.target)}
            onDragEnd={(e) => onCommit(l, e.target)}
            onTransformEnd={(e) => onCommit(l, e.target)}
          />
        ) : null,
      )}
    </KonvaGroup>
  );
}

function KonvaGroup({ x, y, scale, w, h, children }: { x: number; y: number; scale: number; w: number; h: number; children: React.ReactNode }) {
  return (
    <Group x={x} y={y} scaleX={scale} scaleY={scale} clipX={0} clipY={0} clipWidth={w} clipHeight={h}>
      {children}
    </Group>
  );
}

function SafeOverlay({ scene, scale, ox, oy }: { scene: Scene; scale: number; ox: number; oy: number }) {
  const sa = safeArea(scene.w, scene.h);
  return (
    <Rect
      x={ox + sa.left * scale}
      y={oy + sa.top * scale}
      width={(scene.w - sa.left - sa.right) * scale}
      height={(scene.h - sa.top - sa.bottom) * scale}
      stroke="#c0bbff"
      strokeWidth={1}
      dash={[6, 6]}
      opacity={0.7}
      listening={false}
    />
  );
}
