import { toGameCatch } from '../data/api';
import type { Catch, Outing } from '../data/types';
import { catchXpEvents } from '../game/xp';

export type FeedItem =
  | { type: 'catch'; at: string; catch: Catch; outing?: Outing; first: boolean; record: boolean }
  | { type: 'blank'; at: string; outing: Outing };

/** Lo último del grupo: cada captura y las jornadas terminadas en blanco, por orden de publicación. */
export function buildFeed(catches: Catch[], outings: Outing[]): FeedItem[] {
  const byUser = new Map<string, Catch[]>();
  for (const c of catches) byUser.set(c.userId, [...(byUser.get(c.userId) ?? []), c]);
  const events = new Map([...byUser.values()].flatMap((list) => catchXpEvents(list.map(toGameCatch)).map((e) => [e.catchId, e] as const)));
  const withFish = new Set(catches.map((c) => c.outingId));
  return [
    ...catches.map((c): FeedItem => ({ type: 'catch', at: c.createdAt, catch: c, outing: outings.find((o) => o.id === c.outingId), first: events.get(c.id)?.firstOfSpecies ?? false, record: events.get(c.id)?.record ?? false })),
    ...outings.filter((o) => o.endedAt && !withFish.has(o.id)).map((o): FeedItem => ({ type: 'blank', at: o.createdAt > o.endedAt! ? o.createdAt : o.endedAt!, outing: o })),
  ].sort((a, b) => b.at.localeCompare(a.at));
}
