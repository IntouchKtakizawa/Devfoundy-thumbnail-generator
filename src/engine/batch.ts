/** Batch planning: titles -> project docs. Pure, so it is unit-tested without a browser. */
import type { Format, ProjectDoc } from '../core/types';
import { hashString } from '../core/util';
import { makeDoc } from '../store/studio';
import { templatesIn } from '../templates/registry';
import type { Collection } from '../templates/types';

export const BATCH_LIMIT = 100;

export function parseTitles(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((t) => t.replace(/\s+/g, ' ').trim())
    .filter(Boolean)
    .slice(0, BATCH_LIMIT);
}

export interface BatchPlan {
  mode: 'template' | 'collection';
  templateId?: string;
  collection?: Collection;
  subtitle?: string;
  format: Format;
}

/** One document per title. Collection mode rotates through the collection's templates for visual variety. */
export function planBatch(titles: string[], plan: BatchPlan): ProjectDoc[] {
  const pool = plan.mode === 'collection' ? templatesIn({ collection: plan.collection ?? 'devfoundy' }).map((t) => t.id) : [plan.templateId!];
  return titles.map((title, i) =>
    makeDoc({
      title,
      subtitle: plan.subtitle ?? '',
      templateId: pool[i % pool.length],
      format: plan.format,
      seed: hashString(title) % 1_000_000_000,
      name: title,
    }),
  );
}
