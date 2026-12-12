import { useMemo } from 'react';
import { AlignCenter, AlignLeft, AlignRight, Copy, RefreshCw, RotateCcw, ShieldCheck, Trash2, Wand2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { APPROVED_GRADIENTS, C, FONT_LABELS, SCHOOL, type FontKey } from '../../brand/tokens';
import type { Layer, LogoPosition, LogoVariant, Paint, ProjectDoc, Scene, TextLayer } from '../../core/types';
import { FORMATS, customFormat, formatById } from '../../core/util';
import { LOGO_ID, LOGO_POSITIONS } from '../../engine/logo';
import { pickKeywords, tokenize, normWord } from '../../engine/title';
import { getTemplate } from '../../templates/registry';
import { composeScene } from '../../engine/compose';
import { useStudio } from '../../store/studio';
import { Button, ColorInput, Field, Segmented, Select, SectionTitle, Slider, TextInput, Toggle, inputCls } from '../components/primitives';

const BRAND_SWATCHES = [C.orange, C.orangeSoft, C.blueLight, C.blue, C.indigo, C.cream, C.night, SCHOOL.ai, SCHOOL.programming, SCHOOL.cs, SCHOOL.education, SCHOOL.professional];
const FONT_OPTIONS = (Object.keys(FONT_LABELS) as FontKey[]).map((k) => ({ value: k, label: FONT_LABELS[k].label }));

export function DesignPanel({ doc, onChangeTemplate }: { doc: ProjectDoc; onChangeTemplate: () => void }) {
  const setSource = useStudio((s) => s.setSource);
  const setFormat = useStudio((s) => s.setFormat);
  const updateLayer = useStudio((s) => s.updateLayer);
  const select = useStudio((s) => s.select);
  const src = doc.source;
  const def = getTemplate(src.templateId);
  const [title, setTitle] = useState(src.title);
  const [subtitle, setSubtitle] = useState(src.subtitle);
  const [label, setLabel] = useState(src.label);
  useEffect(() => setTitle(src.title), [src.title]);
  useEffect(() => setSubtitle(src.subtitle), [src.subtitle]);
  useEffect(() => setLabel(src.label), [src.label]);

  // Debounced text -> document (keeps typing responsive on large canvases)
  useEffect(() => {
    if (title === src.title) return;
    const t = setTimeout(() => setSource({ title }, 'title'), 140);
    return () => clearTimeout(t);
  }, [title]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (subtitle === src.subtitle) return;
    const t = setTimeout(() => setSource({ subtitle }, 'subtitle'), 140);
    return () => clearTimeout(t);
  }, [subtitle]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (label === src.label) return;
    const t = setTimeout(() => setSource({ label }, 'label'), 140);
    return () => clearTimeout(t);
  }, [label]); // eslint-disable-line react-hooks/exhaustive-deps

  const tokens = tokenize(src.title);
  const auto = pickKeywords(src.title);
  const manual = new Set(src.keywords.map(normWord));
  const isManual = src.keywords.length > 0;
  const toggleWord = (norm: string) => {
    const base = isManual ? src.keywords.map(normWord) : [];
    const next = base.includes(norm) ? base.filter((k) => k !== norm) : [...base, norm];
    setSource({ keywords: next });
  };
  const titleOverride = doc.overrides.title ?? {};
  // Baseline title size from the template itself (without the user's size override)
  const titleBase = useMemo(() => {
    const { maxSize: _m, ...rest } = titleOverride;
    void _m;
    const sc = composeScene({ ...doc, overrides: { ...doc.overrides, title: rest } });
    const t = sc.layers.find((l) => l.id === 'title');
    return t && t.type === 'text' ? t.maxSize : Math.round(Math.min(doc.format.w, doc.format.h) * 0.2);
  }, [doc.source, doc.format]); // eslint-disable-line react-hooks/exhaustive-deps
  const titleMax = typeof titleOverride.maxSize === 'number' ? titleOverride.maxSize : titleBase;

  return (
    <div className="space-y-6">
      <section className="space-y-3">
        <SectionTitle>Content</SectionTitle>
        <Field label="Video title" htmlFor="f-title" hint={`${title.length}/140`}>
          <textarea id="f-title" data-testid="title-input" rows={2} maxLength={140} value={title} onChange={(e) => setTitle(e.target.value)} className={`${inputCls} resize-none`} />
        </Field>
        <Field label="Subtitle" htmlFor="f-sub" hint="optional">
          <TextInput id="f-sub" value={subtitle} maxLength={120} onChange={(e) => setSubtitle(e.target.value)} placeholder="Supporting line" />
        </Field>
        <Field label="Label" htmlFor="f-label" hint="optional">
          <TextInput id="f-label" value={label} maxLength={40} onChange={(e) => setLabel(e.target.value)} placeholder="e.g. Computer science" />
        </Field>
        <Field label="Keyword emphasis" hint={isManual ? <button className="text-brand hover:underline" onClick={() => setSource({ keywords: [] })}>Reset to auto</button> : 'Auto'}>
          <div className="flex flex-wrap gap-1" data-testid="keyword-chips">
            {tokens.map((t) => {
              const on = isManual ? manual.has(t.norm) : auto.indices.includes(t.index);
              return (
                <button
                  key={t.index}
                  aria-pressed={on}
                  onClick={() => toggleWord(t.norm)}
                  className={`rounded px-1.5 py-0.5 text-[12px] transition-colors ${on ? 'bg-brand text-[#160b08]' : 'bg-sunken text-fg-muted hover:text-fg'}`}
                >
                  {t.text}
                </button>
              );
            })}
          </div>
          <p className="pt-1 text-[11px] text-fg-subtle">Click words to override the automatic keyword. Meaning and word order are never changed.</p>
        </Field>
        <Button variant="secondary" icon={<RefreshCw size={14} />} className="w-full" onClick={() => setSource({ seed: Math.floor(Math.random() * 1e9) })} data-testid="regenerate">
          Regenerate composition
        </Button>
      </section>

      <section className="space-y-3">
        <SectionTitle action={<button className="text-[12px] text-brand hover:underline" onClick={onChangeTemplate}>Change</button>}>Template</SectionTitle>
        <div className="rounded-md border border-line bg-raised px-3 py-2">
          <div className="text-[13px] font-medium">{def.name}</div>
          <div className="text-[12px] text-fg-subtle">{def.category} · {def.description}</div>
        </div>
      </section>

      <section className="space-y-3">
        <SectionTitle>Format</SectionTitle>
        <Select
          aria-label="Format"
          value={doc.format.id}
          onChange={(id) => (id === 'custom' ? setFormat(customFormat(doc.format.w, doc.format.h)) : setFormat(formatById(id)))}
          options={[...FORMATS.map((f) => ({ value: f.id, label: `${f.label} · ${f.w}×${f.h}` })), { value: 'custom' as const, label: 'Custom dimensions' }]}
        />
        {doc.format.id === 'custom' && <CustomSize w={doc.format.w} h={doc.format.h} onApply={(w, h) => setFormat(customFormat(w, h))} />}
      </section>

      <section className="space-y-3">
        <SectionTitle>Typography</SectionTitle>
        <Field label="Title font">
          <Select aria-label="Title font" value={(src.font ?? 'sans') as FontKey} onChange={(v) => setSource({ font: v === 'sans' ? undefined : v })} options={FONT_OPTIONS} />
        </Field>
        <Slider
          label="Title size"
          min={50}
          max={150}
          value={Math.round((100 * titleMax) / titleBase)}
          format={(v) => `${v}%`}
          onChange={(v) => updateLayer('title', { maxSize: Math.round((titleBase * v) / 100) }, 'title-size')}
        />
        <Field label="Title alignment">
          <Segmented
            label="Title alignment"
            value={(titleOverride.align as TextLayer['align'] | undefined) ?? ('auto' as TextLayer['align'])}
            onChange={(v) => updateLayer('title', { align: v })}
            options={[
              { value: 'left', label: <AlignLeft size={14} />, title: 'Left' },
              { value: 'center', label: <AlignCenter size={14} />, title: 'Centre' },
              { value: 'right', label: <AlignRight size={14} />, title: 'Right' },
            ]}
          />
        </Field>
        <button className="text-[12px] text-fg-muted hover:text-fg" onClick={() => select('title')}>
          More title settings →
        </button>
      </section>

      <section className="space-y-3">
        <SectionTitle>Colour</SectionTitle>
        <ColorInput label="Accent colour" value={src.accent ?? def.accents[0]} swatches={[...new Set([...def.accents, ...BRAND_SWATCHES])]} onChange={(v) => setSource({ accent: v }, 'accent')} />
        <Field label="Background" hint={src.background ? <button className="text-brand hover:underline" onClick={() => setSource({ background: undefined })}>Use template</button> : 'Template'}>
          <div className="flex flex-wrap gap-1">
            {[C.night, '#101018', C.indigoDeep, C.blue, C.band, C.night2, C.paper, C.cream, '#000000'].map((c) => (
              <button key={c} aria-label={`Background ${c}`} onClick={() => setSource({ background: c })} className={`h-6 w-6 rounded-sm border ${src.background === c ? 'border-brand' : 'border-line-strong'}`} style={{ background: c }} />
            ))}
          </div>
        </Field>
      </section>

      <section className="space-y-3">
        <SectionTitle>
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck size={12} className="text-brand" /> DevFoundy logo
          </span>
        </SectionTitle>
        <LogoControls doc={doc} />
      </section>
    </div>
  );
}

function CustomSize({ w, h, onApply }: { w: number; h: number; onApply: (w: number, h: number) => void }) {
  const [cw, setW] = useState(String(w));
  const [ch, setH] = useState(String(h));
  return (
    <div className="flex items-end gap-2">
      <Field label="Width">
        <TextInput inputMode="numeric" value={cw} onChange={(e) => setW(e.target.value.replace(/\D/g, ''))} />
      </Field>
      <Field label="Height">
        <TextInput inputMode="numeric" value={ch} onChange={(e) => setH(e.target.value.replace(/\D/g, ''))} />
      </Field>
      <Button onClick={() => onApply(Number(cw) || w, Number(ch) || h)}>Apply</Button>
    </div>
  );
}

function LogoControls({ doc }: { doc: ProjectDoc }) {
  const updateLayer = useStudio((s) => s.updateLayer);
  const def = getTemplate(doc.source.templateId);
  const pos = doc.source.logoPosition ?? def.defaultLogo;
  const variant = doc.source.logoVariant ?? def.logoVariant ?? 'lockup';
  const size = doc.source.logoSize ?? 0.068;
  return (
    <div className="space-y-3">
      <Field label="Position">
        <div className="grid grid-cols-2 gap-1" role="radiogroup" aria-label="Logo position">
          {LOGO_POSITIONS.map((p) => (
            <button key={p} role="radio" aria-checked={pos === p} onClick={() => updateLayer(LOGO_ID, { position: p as LogoPosition })} className={`h-7 rounded-md border text-[12px] capitalize ${pos === p ? 'border-brand text-fg' : 'border-line-strong text-fg-muted hover:text-fg'}`}>
              {p.replace('-', ' ')}
            </button>
          ))}
        </div>
      </Field>
      <Field label="Approved variant">
        <Segmented
          label="Logo variant"
          value={variant}
          onChange={(v) => updateLayer(LOGO_ID, { variant: v as LogoVariant })}
          options={[
            { value: 'lockup', label: 'Lockup' },
            { value: 'academy', label: 'Academy' },
            { value: 'mark', label: 'Mark' },
          ]}
        />
      </Field>
      <Slider label="Size" min={45} max={120} value={Math.round(size * 1000)} format={(v) => `${(v / 10).toFixed(1)}%`} onChange={(v) => updateLayer(LOGO_ID, { sizeRatio: v / 1000 }, 'logo-size')} />
      <p className="text-[11px] leading-relaxed text-fg-subtle">Protected layer: always visible, fully opaque, on top and inside the canvas. A dark plate is added automatically when contrast is low; the orange tile is never recoloured.</p>
    </div>
  );
}

// ---------------------------------------------------------------- selected layer

export function LayerPanel({ layer, scene }: { layer: Layer; scene: Scene; doc: ProjectDoc }) {
  const updateLayer = useStudio((s) => s.updateLayer);
  const deleteLayer = useStudio((s) => s.deleteLayer);
  const duplicateLayer = useStudio((s) => s.duplicateLayer);
  const resetLayer = useStudio((s) => s.resetLayer);
  const doc = useStudio((s) => s.doc)!;
  const up = (patch: Record<string, unknown>, key?: string) => updateLayer(layer.id, patch, key);

  if (layer.type === 'logo') {
    return (
      <div className="space-y-4">
        <div className="flex items-start gap-2 rounded-md border border-brand/40 bg-brand/5 p-3">
          <ShieldCheck size={16} className="mt-0.5 shrink-0 text-brand" />
          <div className="text-[12px] leading-relaxed text-fg-muted">
            <div className="font-semibold text-fg">Protected branding layer</div>
            The official DevFoundy logo appears in every export. It cannot be deleted, hidden, faded or moved off-canvas. Drag it to snap between the approved corners.
          </div>
        </div>
        <LogoControls doc={doc} />
      </div>
    );
  }

  const isTemplate = layer.origin === 'template';
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-1">
        <TextInput aria-label="Layer name" value={layer.name} onChange={(e) => up({ name: e.target.value }, 'name')} className="flex-1" />
        <Button size="sm" variant="ghost" icon={<Copy size={13} />} onClick={() => duplicateLayer(layer.id)} aria-label="Duplicate layer" title="Duplicate (⌘D)" />
        <Button size="sm" variant="ghost" icon={<Trash2 size={13} />} onClick={() => deleteLayer(layer.id)} aria-label="Delete layer" title="Delete (⌫)" />
      </div>

      {layer.type === 'text' && <TextControls layer={layer} up={up} />}
      {(layer.type === 'rect' || layer.type === 'ellipse' || (layer.type === 'poly' && layer.fill)) && <FillControls fill={(layer as { fill: Paint }).fill} onChange={(fill) => up({ fill }, 'fill')} />}
      {layer.type === 'rect' && <Slider label="Corner radius" min={0} max={Math.round(Math.min(layer.w, layer.h) / 2)} value={layer.radius ?? 0} onChange={(v) => up({ radius: v }, 'radius')} />}
      {layer.type === 'poly' && layer.stroke && (
        <>
          <ColorInput label="Stroke" value={layer.stroke.color} swatches={BRAND_SWATCHES} onChange={(c) => up({ stroke: { ...layer.stroke!, color: c } }, 'stroke')} />
          <Slider label="Stroke width" min={1} max={40} value={layer.stroke.width} onChange={(v) => up({ stroke: { ...layer.stroke!, width: v } }, 'stroke-w')} />
        </>
      )}
      {layer.type === 'pattern' && (
        <section className="space-y-3">
          <SectionTitle>Element</SectionTitle>
          {layer.colors.slice(0, 3).map((c, i) => (
            <ColorInput key={i} label={`Colour ${i + 1}`} value={c.slice(0, 7)} swatches={BRAND_SWATCHES} onChange={(v) => up({ colors: layer.colors.map((x, j) => (j === i ? v + (x.length === 9 ? x.slice(7) : '') : x)) }, `pc${i}`)} />
          ))}
          <Button size="sm" icon={<Wand2 size={13} />} onClick={() => up({ seed: Math.floor(Math.random() * 1e6) })}>
            Shuffle element
          </Button>
        </section>
      )}
      {layer.type === 'image' && (
        <section className="space-y-3">
          <SectionTitle>Image</SectionTitle>
          <Field label="Fit">
            <Segmented label="Fit" value={layer.fit} onChange={(v) => up({ fit: v })} options={[{ value: 'cover', label: 'Cover' }, { value: 'contain', label: 'Contain' }, { value: 'fill', label: 'Stretch' }]} />
          </Field>
          <Slider label="Corner radius" min={0} max={Math.round(Math.min(layer.w, layer.h) / 2)} value={layer.radius ?? 0} onChange={(v) => up({ radius: v }, 'radius')} />
          <Toggle label="Greyscale" checked={!!layer.grayscale} onChange={(v) => up({ grayscale: v })} />
          <Slider label="Tint" min={0} max={90} value={Math.round((layer.tint?.alpha ?? 0) * 100)} format={(v) => `${v}%`} onChange={(v) => up({ tint: { color: layer.tint?.color ?? C.night, alpha: v / 100 } }, 'tint')} />
        </section>
      )}

      <section className="space-y-3">
        <SectionTitle>Arrange</SectionTitle>
        <div className="grid grid-cols-2 gap-2">
          {(['x', 'y', 'w', 'h'] as const).map((k) => (
            <NumberField key={k} label={k.toUpperCase()} value={Math.round(layer[k])} onChange={(v) => up({ [k]: k === 'w' || k === 'h' ? Math.max(4, v) : v }, `geo-${k}`)} />
          ))}
        </div>
        <Slider label="Rotation" min={-180} max={180} value={Math.round(layer.rotation)} format={(v) => `${v}°`} onChange={(v) => up({ rotation: v }, 'rotation')} />
        <Toggle label="Lock position" checked={layer.locked} onChange={(v) => up({ locked: v })} />
      </section>

      <section className="space-y-3">
        <SectionTitle>Effects</SectionTitle>
        <Slider label="Opacity" min={0} max={100} value={Math.round(layer.opacity * 100)} format={(v) => `${v}%`} onChange={(v) => up({ opacity: v / 100 }, 'opacity')} />
        <Slider label="Blur" min={0} max={40} value={layer.blur ?? 0} format={(v) => `${v}px`} onChange={(v) => up({ blur: v }, 'blur')} />
        <Toggle label="Drop shadow" checked={!!layer.shadow} onChange={(v) => up({ shadow: v ? { color: 'rgba(0,0,0,0.6)', blur: 24, x: 0, y: 8 } : undefined })} />
        {layer.shadow && (
          <>
            <Slider label="Shadow blur" min={0} max={80} value={layer.shadow.blur} onChange={(v) => up({ shadow: { ...layer.shadow!, blur: v } }, 'sh-b')} />
            <Slider label="Shadow offset" min={-40} max={40} value={layer.shadow.y} onChange={(v) => up({ shadow: { ...layer.shadow!, y: v } }, 'sh-y')} />
          </>
        )}
        <Field label="Blend">
          <Select
            value={(layer.blend ?? 'source-over') as string}
            onChange={(v) => up({ blend: v === 'source-over' ? undefined : v })}
            options={[
              { value: 'source-over', label: 'Normal' },
              { value: 'screen', label: 'Screen' },
              { value: 'lighter', label: 'Add' },
              { value: 'multiply', label: 'Multiply' },
              { value: 'overlay', label: 'Overlay' },
              { value: 'soft-light', label: 'Soft light' },
            ]}
          />
        </Field>
      </section>

      {isTemplate && doc.overrides[layer.id] && (
        <Button variant="ghost" size="sm" icon={<RotateCcw size={13} />} onClick={() => resetLayer(layer.id)}>
          Reset to template
        </Button>
      )}
      <p className="text-[11px] text-fg-subtle">{scene.w}×{scene.h} canvas · {isTemplate ? 'Template layer: edits are kept when the title changes.' : 'Added layer.'}</p>
    </div>
  );
}

function NumberField({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  const [v, setV] = useState(String(value));
  useEffect(() => setV(String(value)), [value]);
  return (
    <Field label={label}>
      <TextInput
        inputMode="numeric"
        value={v}
        onChange={(e) => setV(e.target.value)}
        onBlur={() => Number.isFinite(Number(v)) && Number(v) !== value && onChange(Number(v))}
        onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
      />
    </Field>
  );
}

function TextControls({ layer, up }: { layer: TextLayer; up: (p: Record<string, unknown>, k?: string) => void }) {
  const [txt, setTxt] = useState(layer.text);
  useEffect(() => setTxt(layer.text), [layer.text]);
  useEffect(() => {
    if (txt === layer.text) return;
    const t = setTimeout(() => up({ text: txt }, 'text'), 140);
    return () => clearTimeout(t);
  }, [txt]); // eslint-disable-line react-hooks/exhaustive-deps
  const color = typeof layer.color === 'string' ? layer.color : layer.color.stops[0][1];
  return (
    <section className="space-y-3">
      <SectionTitle>Text</SectionTitle>
      <textarea aria-label="Text content" data-testid="layer-text" rows={2} value={txt} onChange={(e) => setTxt(e.target.value)} className={`${inputCls} resize-none`} />
      <div className="grid grid-cols-2 gap-2">
        <Field label="Font">
          <Select aria-label="Font" value={(layer.font in FONT_LABELS ? layer.font : 'sans') as FontKey} onChange={(v) => up({ font: v })} options={FONT_OPTIONS} />
        </Field>
        <Field label="Weight">
          <Select aria-label="Weight" value={String(layer.weight)} onChange={(v) => up({ weight: Number(v) })} options={['400', '500', '600', '700', '800'].map((x) => ({ value: x, label: x }))} />
        </Field>
      </div>
      <Slider label="Max size" min={8} max={Math.max(400, layer.maxSize)} value={layer.maxSize} format={(v) => `${v}px`} onChange={(v) => up({ maxSize: v, minSize: Math.min(layer.minSize, v) }, 'maxSize')} />
      <Slider label="Min size" min={6} max={layer.maxSize} value={layer.minSize} format={(v) => `${v}px`} onChange={(v) => up({ minSize: v }, 'minSize')} />
      <div className="grid grid-cols-2 gap-2">
        <Field label="Align">
          <Segmented label="Align" value={layer.align} onChange={(v) => up({ align: v })} options={[{ value: 'left', label: <AlignLeft size={13} /> }, { value: 'center', label: <AlignCenter size={13} /> }, { value: 'right', label: <AlignRight size={13} /> }]} />
        </Field>
        <Field label="Vertical">
          <Segmented label="Vertical align" value={layer.valign} onChange={(v) => up({ valign: v })} options={[{ value: 'top', label: 'Top' }, { value: 'middle', label: 'Mid' }, { value: 'bottom', label: 'Bot' }]} />
        </Field>
      </div>
      <ColorInput label="Colour" value={color} swatches={BRAND_SWATCHES} onChange={(c) => up({ color: c }, 'color')} />
      {layer.emphasis && (
        <>
          <ColorInput label="Keyword colour" value={layer.emphasis.color} swatches={BRAND_SWATCHES} onChange={(c) => up({ emphasis: { ...layer.emphasis!, color: c } }, 'ecolor')} />
          <Field label="Keyword style">
            <Select
              value={layer.emphasis.mode}
              onChange={(m) => up({ emphasis: { ...layer.emphasis!, mode: m, scale: m === 'scale' ? 1.35 : layer.emphasis!.scale } })}
              options={[
                { value: 'color', label: 'Accent colour' },
                { value: 'serif', label: 'Italic serif' },
                { value: 'box', label: 'Highlight box' },
                { value: 'underline', label: 'Underline' },
                { value: 'outline', label: 'Outline' },
                { value: 'scale', label: 'Larger' },
              ]}
            />
          </Field>
        </>
      )}
      <Slider label="Letter spacing" min={-10} max={30} value={Math.round(layer.tracking * 100)} format={(v) => `${(v / 100).toFixed(2)}em`} onChange={(v) => up({ tracking: v / 100 }, 'tracking')} />
      <Slider label="Line height" min={80} max={160} value={Math.round(layer.lineHeight * 100)} format={(v) => (v / 100).toFixed(2)} onChange={(v) => up({ lineHeight: v / 100 }, 'lh')} />
      <Toggle label="Uppercase" checked={!!layer.uppercase} onChange={(v) => up({ uppercase: v })} />
    </section>
  );
}

function FillControls({ fill, onChange }: { fill: Paint; onChange: (p: Paint) => void }) {
  const isGrad = typeof fill !== 'string' && fill.type === 'linear';
  const a = typeof fill === 'string' ? fill : fill.stops[0][1];
  const b = typeof fill === 'string' ? C.blue : fill.stops[fill.stops.length - 1][1];
  const angle = isGrad ? (fill as { angle: number }).angle : 135;
  const hex = (c: string) => (/^#[0-9a-f]{6}/i.test(c) ? c.slice(0, 7) : '#000000');
  return (
    <section className="space-y-3">
      <SectionTitle>Fill</SectionTitle>
      <Segmented label="Fill type" value={isGrad ? 'gradient' : 'solid'} onChange={(v) => onChange(v === 'solid' ? hex(a) : { type: 'linear', angle, stops: [[0, hex(a)], [1, hex(b)]] })} options={[{ value: 'solid', label: 'Solid' }, { value: 'gradient', label: 'Gradient' }]} />
      <ColorInput label={isGrad ? 'From' : 'Colour'} value={hex(a)} swatches={BRAND_SWATCHES} onChange={(c) => onChange(isGrad ? { type: 'linear', angle, stops: [[0, c], [1, hex(b)]] } : c)} />
      {isGrad && (
        <>
          <ColorInput label="To" value={hex(b)} onChange={(c) => onChange({ type: 'linear', angle, stops: [[0, hex(a)], [1, c]] })} />
          <Slider label="Angle" min={0} max={360} value={angle} format={(v) => `${v}°`} onChange={(v) => onChange({ type: 'linear', angle: v, stops: [[0, hex(a)], [1, hex(b)]] })} />
          <Field label="Approved gradients">
            <div className="flex gap-1">
              {APPROVED_GRADIENTS.map((g) => (
                <button key={g.name} title={g.name} aria-label={g.name} onClick={() => onChange({ type: 'linear', angle: g.angle, stops: [[0, g.stops[0]], [1, g.stops[1]]] })} className="h-6 flex-1 rounded-sm border border-line-strong" style={{ background: `linear-gradient(${g.angle}deg, ${g.stops[0]}, ${g.stops[1]})` }} />
              ))}
            </div>
          </Field>
        </>
      )}
    </section>
  );
}
