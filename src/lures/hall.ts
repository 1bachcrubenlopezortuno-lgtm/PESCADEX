import { isValidCatch } from '../game/xp';
import { toGameCatch } from '../data/api';
import type { Catch, Lure } from '../data/types';

export interface HallEntry {
  lure: Lure;
  catches: Catch[];
  best: Catch | null;
}

/** Señuelos por número de capturas con foto; a igualdad, por la pieza más pesada. */
export function hallOfFame(lures: Lure[], catches: Catch[]): HallEntry[] {
  return lures
    .map((lure) => {
      const mine = catches.filter((c) => c.lureId === lure.id && isValidCatch(toGameCatch(c)));
      const best = mine.reduce<Catch | null>((b, c) => (!b || (c.weightG ?? 0) > (b.weightG ?? 0) ? c : b), null);
      return { lure, catches: mine, best };
    })
    .sort((a, b) => b.catches.length - a.catches.length || (b.best?.weightG ?? 0) - (a.best?.weightG ?? 0) || a.lure.name.localeCompare(b.lure.name));
}
