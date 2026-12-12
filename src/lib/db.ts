/** IndexedDB persistence (projects, export history, settings, autosave). No account or backend required. */
import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { ProjectDoc } from '../core/types';

export interface HistoryEntry {
  id?: number;
  projectId?: string;
  title: string;
  filename: string;
  format: string;
  width: number;
  height: number;
  bytes: number;
  templateId: string;
  thumbnail: string;
  createdAt: number;
}

interface StudioDB extends DBSchema {
  projects: { key: string; value: ProjectDoc; indexes: { updatedAt: number } };
  history: { key: number; value: HistoryEntry; indexes: { createdAt: number } };
  kv: { key: string; value: unknown };
}

const DB_NAME = 'devfoundy-thumbnail-studio';
let dbp: Promise<IDBPDatabase<StudioDB>> | null = null;

export function db() {
  if (!dbp) {
    dbp = openDB<StudioDB>(DB_NAME, 1, {
      upgrade(d) {
        const p = d.createObjectStore('projects', { keyPath: 'id' });
        p.createIndex('updatedAt', 'updatedAt');
        const h = d.createObjectStore('history', { keyPath: 'id', autoIncrement: true });
        h.createIndex('createdAt', 'createdAt');
        d.createObjectStore('kv');
      },
    });
  }
  return dbp;
}

/** Test hook: drop the cached connection. */
export function resetDbConnection() {
  dbp = null;
}

export const projects = {
  async list(): Promise<ProjectDoc[]> {
    const all = await (await db()).getAllFromIndex('projects', 'updatedAt');
    return all.reverse();
  },
  async get(id: string) {
    return (await db()).get('projects', id);
  },
  async put(doc: ProjectDoc) {
    await (await db()).put('projects', doc);
  },
  async remove(id: string) {
    await (await db()).delete('projects', id);
  },
};

export const history = {
  async list(limit = 200): Promise<HistoryEntry[]> {
    const all = await (await db()).getAllFromIndex('history', 'createdAt');
    return all.reverse().slice(0, limit);
  },
  async add(e: HistoryEntry) {
    const d = await db();
    await d.add('history', e);
    const count = await d.count('history');
    if (count > 300) {
      const keys = await d.getAllKeys('history');
      for (const k of keys.slice(0, count - 300)) await d.delete('history', k);
    }
  },
  async clear() {
    await (await db()).clear('history');
  },
};

export const kv = {
  async get<T>(key: string, fallback: T): Promise<T> {
    const v = await (await db()).get('kv', key);
    return (v as T) ?? fallback;
  },
  async set(key: string, value: unknown) {
    await (await db()).put('kv', value, key);
  },
};
