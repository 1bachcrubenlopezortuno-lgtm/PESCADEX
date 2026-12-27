import type { PhotoInfo } from '../data/photoInfo';
import { MAX_OUTING_MS } from './times';

/**
 * Se queda con las fotos de una misma jornada: el bloque de 18 h con más fotos y, a igualdad, el más
 * reciente. Si ya había peces con foto, solo entran las que caben con ellos. Las que no dicen su hora van al final.
 */
export function pickDay(infos: PhotoInfo[], existing: Date[] = []): { kept: PhotoInfo[]; dropped: number } {
  const timed = infos.filter((i) => i.takenAt).sort((a, b) => a.takenAt!.getTime() - b.takenAt!.getTime());
  const old = existing.map((d) => d.getTime());
  let best: PhotoInfo[] = [];
  for (const first of timed) {
    const from = Math.min(first.takenAt!.getTime(), ...old);
    const block = timed.filter((i) => i.takenAt!.getTime() >= from && i.takenAt!.getTime() - from <= MAX_OUTING_MS);
    if (old.length && Math.max(...old) - from > MAX_OUTING_MS) continue;
    if (block.length >= best.length) best = block;
  }
  return { kept: [...best, ...infos.filter((i) => !i.takenAt)], dropped: timed.length - best.length };
}
