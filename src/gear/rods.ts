import type { Rod } from '../data/types';

/** La caña con todo su montaje en una línea, tal como se guarda en la jornada. */
export function rodText(r: Rod): string {
  const parts = [r.rod && `caña ${r.rod}`, r.reel && `carrete ${r.reel}`, r.action && `acción ${r.action}`, r.line && `línea ${r.line}`, r.leader && `bajo ${r.leader}`, r.extras].filter(Boolean);
  return parts.length ? `${r.name}: ${parts.join(', ')}` : r.name;
}

export const gearLines = (gear: string | null | undefined): string[] => (gear ?? '').split('\n').map((l) => l.trim()).filter(Boolean);

/** Si en la jornada solo se usó una caña, es la de la captura. Con varias no se puede saber cuál fue. */
export function inheritedGear(gear: string | null | undefined): string {
  const lines = gearLines(gear);
  return lines.length === 1 ? lines[0] : '';
}

/** Equipos escritos a mano hace poco, sin repetir. */
export function recentGear(items: { gear?: string | null }[]): string[] {
  return [...new Set(items.flatMap((i) => gearLines(i.gear)))];
}
