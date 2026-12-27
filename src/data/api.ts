/**
 * Lo que usan las pantallas. Igual que `remote`, pero aguanta sin cobertura:
 * - lo que se lee se recuerda, y si no hay red se devuelve lo último que se vio;
 * - jornadas, capturas y fotos nuevas se guardan primero en el móvil y se suben cuando se puede.
 */
import { cacheGet, cacheSet, enqueue, pendingItems, removeItems, updateItem, type Item, type Op } from '../offline/outbox';
import { isNetworkError, withTimeout } from '../offline/net';
import { flush } from '../offline/sync';
import { tideZone, type Tide } from '../outings/conditions';
import { fetchTide } from '../weather/openMeteo';
import * as remote from './remote';
import { rememberedProfile } from './session';
import type { LatLng, Catch, NewCatch, NewOuting, Outing } from './types';

export * from './remote';

export type Saved = 'subido' | 'pendiente';

const me = () => rememberedProfile()?.id ?? null;
const pending = async (): Promise<Item[]> => {
  const id = me();
  return id ? pendingItems(id) : [];
};

const READ_TIMEOUT = 8_000;
async function cached<T>(key: string, read: () => Promise<T>): Promise<T> {
  if (!navigator.onLine) {
    const old = await cacheGet<T>(key);
    if (old !== undefined) return old;
  }
  try {
    const fresh = await withTimeout(read(), READ_TIMEOUT);
    void cacheSet(key, fresh);
    return fresh;
  } catch (e) {
    if (isNetworkError(e)) {
      const old = await cacheGet<T>(key);
      if (old !== undefined) return old;
    }
    throw e;
  }
}

/** Guarda en el móvil y trata de subirlo en el momento. Lanza solo si el servidor lo rechaza. */
async function save(op: Op): Promise<Saved> {
  const user = me();
  if (!user) throw new Error('not_authenticated');
  await enqueue(op, user);
  await flush();
  const left = (await pendingItems(user)).find((i) => i.kind === op.kind && i.id === op.id);
  if (!left) return 'subido';
  if (!left.error) return 'pendiente';
  await removeItems([left.seq!]);
  throw new Error(left.error);
}

// ---------- Lecturas ----------
export const listProfiles = () => cached('profiles', remote.listProfiles);
export const listLures = () => cached('lures', remote.listLures);
export const listRods = () => cached('rods', remote.listRods);
export const listCustomSpecies = () => cached('species', remote.listCustomSpecies);
export const listReactions = () => cached('reactions', remote.listReactions);
export const listComments = () => cached('comments', remote.listComments);
export const listSpots = () => cached('spots', remote.listSpots);

const urls = new Map<string, string>();
function photoUrl(i: Item & { kind: 'photo' }): string {
  if (!urls.has(i.id)) urls.set(i.id, URL.createObjectURL(i.photo));
  return urls.get(i.id)!;
}

function localOuting(o: NewOuting, i: Item): Outing {
  return { id: o.id, ownerId: i.userId, startedAt: o.startedAt, endedAt: o.endedAt ?? null, mode: o.mode, note: o.note ?? null, placeName: o.placeName ?? null, conditions: o.conditions ?? {}, companionIds: o.companionIds, approx: null, exact: o.location, shareExact: o.shareExact, gear: o.gear || null, createdAt: i.at, pending: true };
}
function localCatch(c: NewCatch, i: Item): Catch {
  return { id: c.id, outingId: c.outingId, userId: i.userId, speciesId: c.speciesId, caughtAt: c.caughtAt, weightG: c.weightG ?? null, lengthCm: c.lengthCm ?? null, bait: c.bait || null, gear: c.gear || null, lureId: c.lureId ?? null, note: c.note || null, shareExact: c.shareExact, approx: null, exact: c.location, photoUrls: [], photoPaths: [], createdAt: i.at, pending: true };
}

async function allOutings(): Promise<Outing[]> {
  const [server, queue] = await Promise.all([cached('outings', () => remote.listOutings({})), pending()]);
  const ids = new Set(server.map((o) => o.id));
  const mine = queue.flatMap((i) => (i.kind === 'outing' && !ids.has(i.id) ? [localOuting(i.outing, i)] : []));
  const ends = new Map(queue.flatMap((i) => (i.kind === 'end' ? [[i.id, i.endedAt] as const] : [])));
  return [...mine, ...server].map((o) => (ends.has(o.id) ? { ...o, endedAt: ends.get(o.id)! } : o)).sort((a, b) => b.startedAt.localeCompare(a.startedAt));
}

async function allCatches(): Promise<Catch[]> {
  const [server, queue] = await Promise.all([cached('catches', () => remote.listCatches({})), pending()]);
  const ids = new Set(server.map((c) => c.id));
  const mine = queue.flatMap((i) => (i.kind === 'catch' && !ids.has(i.id) ? [localCatch(i.catch, i)] : []));
  const photos = queue.filter((i): i is Item & { kind: 'photo' } => i.kind === 'photo');
  return [...mine, ...server]
    .map((c) => {
      // La foto puede haber llegado aunque no nos enterásemos: no contarla dos veces.
      const extra = photos.filter((p) => p.catchId === c.id && !c.photoPaths.some((x) => x.includes(p.id)));
      return extra.length ? { ...c, pending: true, photoUrls: [...c.photoUrls, ...extra.map(photoUrl)], photoPaths: [...c.photoPaths, ...extra.map(() => '')] } : c;
    })
    .sort((a, b) => b.caughtAt.localeCompare(a.caughtAt));
}

export async function listOutings(f: { userId?: string } = {}): Promise<Outing[]> {
  const all = await allOutings();
  return f.userId ? all.filter((o) => o.ownerId === f.userId || o.companionIds.includes(f.userId!)) : all;
}

export async function listCatches(f: { userId?: string; outingId?: string } = {}): Promise<Catch[]> {
  return (await allCatches()).filter((c) => (!f.userId || c.userId === f.userId) && (!f.outingId || c.outingId === f.outingId));
}

export async function getOuting(id: string): Promise<{ outing: Outing; catches: Catch[] }> {
  const [outings, catches] = await Promise.all([allOutings(), listCatches({ outingId: id })]);
  const outing = outings.find((o) => o.id === id);
  if (!outing) throw new Error('not_found');
  return { outing, catches };
}

export async function getCatch(id: string): Promise<Catch> {
  const c = (await allCatches()).find((x) => x.id === id);
  if (!c) throw new Error('not_found');
  return c;
}

// ---------- Escrituras que aguantan sin cobertura ----------
export const createOuting = (o: NewOuting) => save({ kind: 'outing', id: o.id, outing: o });
export const createCatch = (c: NewCatch) => save({ kind: 'catch', id: c.id, catch: c });
export const addCatchPhoto = (catchId: string, photo: Blob) => save({ kind: 'photo', id: crypto.randomUUID(), catchId, photo });

export async function endOuting(id: string, endedAt: string): Promise<Saved> {
  return save({ kind: 'end', id, endedAt });
}

async function tideZoneOf(outingId: string, at: LatLng | null): Promise<LatLng | null> {
  const mode = (await allOutings()).find((o) => o.id === outingId)?.mode;
  return mode ? tideZone(mode, at) : null;
}

async function tideOfCatch(id: string, p: remote.CatchPatch): Promise<Tide | null> {
  const c = await getCatch(id);
  const at = await tideZoneOf(c.outingId, p.location ?? c.exact ?? c.approx);
  return at ? withTimeout(fetchTide(at, p.caughtAt ?? c.caughtAt), 8_000) : null;
}

/** Editar o borrar algo que aún no se ha subido se hace en el propio móvil. */
export async function updateCatch(id: string, p: remote.CatchPatch): Promise<void> {
  const local = (await pending()).find((i) => i.kind === 'catch' && i.id === id);
  if (local?.kind === 'catch') {
    const location = p.location ?? local.catch.location;
    const tideAt = p.location ? await tideZoneOf(local.catch.outingId, p.location) : local.catch.tideAt;
    return updateItem({ ...local, error: undefined, catch: { ...local.catch, ...p, caughtAt: p.caughtAt ?? local.catch.caughtAt, location, tideAt } });
  }
  if (!p.caughtAt && !p.location) return remote.updateCatch(id, p);
  // Otra hora u otro sitio, otra marea. Si no se puede consultar y ha cambiado la hora, se vacía: mejor nada que la de otra hora.
  const tide = await tideOfCatch(id, p).catch(() => (p.caughtAt ? null : undefined));
  return remote.updateCatch(id, { ...p, tide });
}

export async function setCatchLocation(id: string, at: LatLng): Promise<void> {
  const local = (await pending()).find((i) => i.kind === 'catch' && i.id === id);
  if (local?.kind === 'catch') return updateItem({ ...local, error: undefined, catch: { ...local.catch, location: at, tideAt: await tideZoneOf(local.catch.outingId, at) } });
  return remote.setCatchLocation(id, at);
}

export async function updateOuting(id: string, p: remote.OutingPatch): Promise<void> {
  const local = (await pending()).find((i) => i.kind === 'outing' && i.id === id);
  if (local?.kind === 'outing') return updateItem({ ...local, error: undefined, outing: { ...local.outing, ...p } });
  return remote.updateOuting(id, p);
}

export async function deleteCatch(id: string): Promise<void> {
  const q = await pending();
  const gone = q.filter((i) => (i.kind === 'catch' && i.id === id) || (i.kind === 'photo' && i.catchId === id));
  if (!q.some((i) => i.kind === 'catch' && i.id === id)) await remote.deleteCatch(id);
  await removeItems(gone.map((i) => i.seq!));
}

export async function deleteOuting(id: string): Promise<void> {
  const q = await pending();
  const catches = new Set(q.flatMap((i) => (i.kind === 'catch' && i.catch.outingId === id ? [i.id] : [])));
  if (!q.some((i) => i.kind === 'outing' && i.id === id)) await remote.deleteOuting(id);
  await removeItems(q.filter((i) => ((i.kind === 'outing' || i.kind === 'end') && i.id === id) || (i.kind === 'catch' && catches.has(i.id)) || (i.kind === 'photo' && catches.has(i.catchId))).map((i) => i.seq!));
}
