import * as remote from '../data/remote';
import { rememberedProfile } from '../data/session';
import { fetchConditions, fetchTide } from '../weather/openMeteo';
import { isNetworkError, withTimeout } from './net';
import { pendingItems, removeItems, updateItem, type Item } from './outbox';

async function send(i: Item): Promise<void> {
  switch (i.kind) {
    case 'outing': {
      // Apuntada sin cobertura: el tiempo que hacía se completa ahora.
      const o = i.outing;
      const blank = !o.conditions || Object.keys(o.conditions).length === 0;
      const conditions = blank && o.location ? await withTimeout(fetchConditions(o.location, o.startedAt, o.mode), 8_000).catch(() => null) : null;
      return withTimeout(remote.createOuting(conditions ? { ...o, conditions } : o), 15_000);
    }
    case 'end':
      return withTimeout(remote.endOuting(i.id, i.endedAt), 15_000);
    case 'catch': {
      // La marea es un extra: si no se puede consultar, la captura se sube sin ella.
      const c = i.catch;
      const tide = c.tideAt ? await withTimeout(fetchTide(c.tideAt, c.caughtAt), 8_000).catch(() => null) : null;
      return withTimeout(remote.createCatch(tide ? { ...c, tide } : c), 15_000);
    }
    case 'photo':
      return withTimeout(remote.addCatchPhoto(i.catchId, i.photo, i.id), 60_000);
  }
}

let running: Promise<void> | null = null;
let again = false;

/** Sube lo pendiente en orden. Se para al primer fallo de red; lo rechazado queda marcado y no bloquea al resto. */
export function flush(): Promise<void> {
  if (running) {
    again = true;
    return running;
  }
  running = (async () => {
    do {
      again = false;
      const user = rememberedProfile()?.id;
      if (!user || !navigator.onLine) return;
      for (const item of await pendingItems(user)) {
        if (item.error) continue;
        try {
          await send(item);
          await removeItems([item.seq!]);
        } catch (e) {
          if (isNetworkError(e)) return;
          await updateItem({ ...item, error: e instanceof Error ? e.message : 'error' });
        }
      }
    } while (again);
  })().finally(() => {
    running = null;
  });
  return running;
}

/** Vuelve a intentar también lo que el servidor rechazó. */
export async function retryAll(): Promise<void> {
  const user = rememberedProfile()?.id;
  if (!user) return;
  for (const i of await pendingItems(user)) if (i.error) await updateItem({ ...i, error: undefined });
  await flush();
}
