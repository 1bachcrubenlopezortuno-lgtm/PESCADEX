const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

export function monthsLabel(months: number[]): string {
  if (months.length === 12) return 'Todo el año';
  const set = new Set(months);
  // agrupa en rangos circulares
  const start = [...set].find((m) => !set.has(m === 1 ? 12 : m - 1)) ?? months[0];
  const ranges: [number, number][] = [];
  let m = start;
  for (let i = 0; i < 12; i++) {
    if (set.has(m)) {
      if (ranges.length && ranges[ranges.length - 1][1] === (m === 1 ? 12 : m - 1)) ranges[ranges.length - 1][1] = m;
      else ranges.push([m, m]);
    }
    m = m === 12 ? 1 : m + 1;
  }
  return ranges.map(([a, b]) => (a === b ? MONTHS[a - 1] : `${MONTHS[a - 1]}–${MONTHS[b - 1]}`)).join(', ');
}

export function formatWeight(g: number): string {
  return g >= 1000 ? `${(g / 1000).toLocaleString('es-ES', { maximumFractionDigits: 2 })} kg` : `${g} g`;
}

export function formatLength(cm: number): string {
  return `${cm.toLocaleString('es-ES')} cm`;
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('es-ES', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

/** "sábado, 22 de noviembre de 2026" con la inicial en mayúscula. */
export function formatDay(iso: string): string {
  const s = new Date(iso).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
}

/** "dom, 22 nov 2026", para listas. */
export function formatDayShort(iso: string): string {
  return new Date(iso).toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
}

const rtf = new Intl.RelativeTimeFormat('es', { numeric: 'auto' });
/** "hace 5 minutos", "ayer"… y a partir de una semana, la fecha. */
export function timeAgo(iso: string, now = Date.now()): string {
  const min = Math.round((new Date(iso).getTime() - now) / 60_000);
  if (min > -1) return 'ahora mismo';
  if (min > -60) return rtf.format(min, 'minute');
  if (min > -60 * 24) return rtf.format(Math.round(min / 60), 'hour');
  if (min > -60 * 24 * 7) return rtf.format(Math.round(min / 1440), 'day');
  return new Date(iso).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });
}

/** 'YYYY-MM-DDTHH:mm' en hora local, para <input type="datetime-local">. */
export function toLocalInput(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
