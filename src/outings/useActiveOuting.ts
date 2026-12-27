import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../auth/AuthProvider';
import { useGeolocation } from '../catches/useGeolocation';
import { createOuting, endOuting, listOutings } from '../data/api';
import type { LatLng, Outing, OutingMode } from '../data/types';
import type { Conditions } from './conditions';
import { MAX_OUTING_MS } from './times';

export const ACTIVE_WINDOW_MS = MAX_OUTING_MS;

export function isActive(o: Outing, now = Date.now()): boolean {
  return o.endedAt === null && now - new Date(o.startedAt).getTime() < ACTIVE_WINDOW_MS;
}

export interface StartInput {
  mode: OutingMode;
  companionIds: string[];
  shareExact: boolean;
  note?: string;
  placeName?: string;
  conditions?: Conditions;
  gear?: string;
}

export function useActiveOuting() {
  const { profile } = useAuth();
  const { request } = useGeolocation();
  const [active, setActive] = useState<Outing | null>(null);
  /** En curso, pero de otra persona que te ha etiquetado. */
  const [tagged, setTagged] = useState<Outing | null>(null);
  const [loading, setLoading] = useState(true);
  const userId = profile!.id;

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const mine = await listOutings({ userId });
      setActive(mine.find((o) => o.ownerId === userId && isActive(o)) ?? null);
      setTagged(mine.find((o) => o.ownerId !== userId && isActive(o)) ?? null);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const start = useCallback(
    async (input: StartInput, knownLocation?: LatLng | null): Promise<Outing> => {
      const location = knownLocation !== undefined ? knownLocation : await request();
      const outing: Outing = {
        id: crypto.randomUUID(),
        ownerId: userId,
        startedAt: new Date().toISOString(),
        endedAt: null,
        mode: input.mode,
        note: input.note ?? null,
        placeName: input.placeName ?? null,
        conditions: input.conditions ?? {},
        companionIds: input.companionIds,
        approx: null,
        exact: location,
        shareExact: input.shareExact,
        gear: input.gear?.trim() || null,
        createdAt: new Date().toISOString(),
      };
      await createOuting({ id: outing.id, startedAt: outing.startedAt, mode: input.mode, companionIds: input.companionIds, location, shareExact: input.shareExact, note: input.note, placeName: input.placeName, conditions: input.conditions, gear: input.gear });
      setActive(outing);
      return outing;
    },
    [request, userId],
  );

  const end = useCallback(async () => {
    if (!active) return;
    await endOuting(active.id, new Date().toISOString());
    setActive(null);
  }, [active]);

  return { active, tagged, loading, start, end, reload };
}
