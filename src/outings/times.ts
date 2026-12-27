/** Ninguna jornada dura más: también es el tiempo que sigue «en curso» si no se termina. */
export const MAX_OUTING_MS = 18 * 3600_000;

export function localDateTime(day: string, time: string, addDays = 0): Date {
  const [y, m, d] = day.split('-').map(Number);
  const [hh, mm] = time.split(':').map(Number);
  return new Date(y, m - 1, d + addDays, hh, mm);
}

const pad = (n: number) => String(n).padStart(2, '0');
export function dayOf(at: string | Date): string {
  const d = new Date(at);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
export function timeOf(at: string | Date | null): string {
  if (!at) return '';
  const d = new Date(at);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export interface OutingRange {
  start: Date;
  end: Date | null;
  /** Termina al día siguiente. */
  overnight: boolean;
  error?: string;
}

/** Inicio y fin de una jornada. Si «Hasta» es anterior a «Desde», termina al día siguiente. */
export function outingRange(day: string, from: string, to: string): OutingRange {
  const start = localDateTime(day, from);
  if (!to) return { start, end: null, overnight: false };
  const overnight = to < from;
  const end = localDateTime(day, to, overnight ? 1 : 0);
  if (to === from) return { start, end, overnight, error: 'La hora de fin no puede ser igual a la de inicio.' };
  if (end.getTime() - start.getTime() > MAX_OUTING_MS) return { start, end, overnight, error: 'Son más de 18 horas. Revisa las horas de inicio y fin.' };
  return { start, end, overnight };
}

/** Momento de un pez a partir de su hora. Sin hora, el inicio de la jornada. */
export function fishTime(r: OutingRange, day: string, time: string): Date {
  if (!time) return r.start;
  const same = localDateTime(day, time);
  if (!r.overnight || !r.end || same >= r.start) return same;
  const next = localDateTime(day, time, 1);
  // Fuera de la jornada por poco (p. ej. un pez antes de «Desde»): el día que quede más cerca.
  return next.getTime() - r.end.getTime() <= r.start.getTime() - same.getTime() ? next : same;
}
