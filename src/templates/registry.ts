/**
 * Template registry. Every file in ./defs exporting `templates: TemplateDef[]` (or a default TemplateDef) is
 * registered automatically: adding a template never touches the editor or engine.
 */
import type { Category, Collection, TemplateDef } from './types';

type Mod = { default?: TemplateDef; templates?: TemplateDef[] };
const modules = import.meta.glob<Mod>('./defs/*.ts', { eager: true });

const list: TemplateDef[] = [];
const byId = new Map<string, TemplateDef>();

export function registerTemplate(def: TemplateDef) {
  if (byId.has(def.id)) throw new Error(`Duplicate template id: ${def.id}`);
  byId.set(def.id, def);
  list.push(def);
}

for (const path of Object.keys(modules).sort()) {
  const m = modules[path];
  for (const def of [...(m.templates ?? []), ...(m.default ? [m.default] : [])]) registerTemplate(def);
}

const ORDER: Category[] = ['Technology', 'Educational', 'Cinematic', 'Developer', 'Marketing'];
list.sort((a, b) => ORDER.indexOf(a.category) - ORDER.indexOf(b.category));

export function allTemplates(): readonly TemplateDef[] {
  return list;
}

export function getTemplate(id: string): TemplateDef {
  const t = byId.get(id) ?? list[0];
  if (!t) throw new Error('No templates registered');
  return t;
}

export function hasTemplate(id: string) {
  return byId.has(id);
}

export function templatesIn(filter: { category?: Category | 'All'; collection?: Collection | 'all'; query?: string }) {
  const q = filter.query?.trim().toLowerCase();
  return list.filter(
    (t) =>
      (!filter.category || filter.category === 'All' || t.category === filter.category) &&
      (!filter.collection || filter.collection === 'all' || t.collections.includes(filter.collection)) &&
      (!q || t.name.toLowerCase().includes(q) || t.tags.some((g) => g.includes(q)) || t.description.toLowerCase().includes(q)),
  );
}

export const DEFAULT_TEMPLATE_ID = 'the-future-is-built';
