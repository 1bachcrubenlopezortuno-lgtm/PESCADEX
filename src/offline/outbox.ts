import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { NewCatch, NewOuting } from '../data/types';

/** Lo que se ha guardado en el móvil y falta por subir, en el orden en que se hizo. */
export type Op =
  | { kind: 'outing'; id: string; outing: NewOuting }
  | { kind: 'end'; id: string; endedAt: string }
  | { kind: 'catch'; id: string; catch: NewCatch }
  | { kind: 'photo'; id: string; catchId: string; photo: Blob };

export type Item = Op & { seq?: number; userId: string; at: string; error?: string };

interface Schema extends DBSchema {
  outbox: { key: number; value: Item };
  cache: { key: string; value: unknown };
}

let db: Promise<IDBPDatabase<Schema>> | null = null;
function open() {
  db ??= openDB<Schema>('pescadex', 1, {
    upgrade(d) {
      d.createObjectStore('outbox', { keyPath: 'seq', autoIncrement: true });
      d.createObjectStore('cache');
    },
  }).catch((e) => {
    db = null; // p. ej. navegación privada: se podrá volver a intentar
    throw e;
  });
  return db;
}

const listeners = new Set<() => void>();
export function onOutboxChange(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
const changed = () => listeners.forEach((f) => f());

export async function enqueue(op: Op, userId: string): Promise<void> {
  await (await open()).add('outbox', { ...op, userId, at: new Date().toISOString() });
  changed();
}

export async function pendingItems(userId: string): Promise<Item[]> {
  try {
    return (await (await open()).getAll('outbox')).filter((i) => i.userId === userId);
  } catch {
    return [];
  }
}

export async function updateItem(item: Item): Promise<void> {
  await (await open()).put('outbox', item);
  changed();
}

export async function removeItems(seqs: number[]): Promise<void> {
  const tx = (await open()).transaction('outbox', 'readwrite');
  await Promise.all([...seqs.map((s) => tx.store.delete(s)), tx.done]);
  changed();
}

export async function cacheGet<T>(key: string): Promise<T | undefined> {
  try {
    return (await (await open()).get('cache', key)) as T | undefined;
  } catch {
    return undefined;
  }
}

export async function cacheSet(key: string, value: unknown): Promise<void> {
  try {
    await (await open()).put('cache', value, key);
  } catch {
    /* sin caché se sigue funcionando con conexión */
  }
}

/** Al cerrar sesión se olvida lo leído; lo pendiente de subir se conserva para su dueño. */
export async function clearCache(): Promise<void> {
  try {
    await (await open()).clear('cache');
    if ('caches' in window) await caches.delete('fotos');
  } catch {
    /* nada que borrar */
  }
}
