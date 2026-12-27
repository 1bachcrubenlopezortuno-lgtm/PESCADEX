import type { LatLng, OutingMode } from '../data/types';
import type { Conditions, Sky, Tide, Water, Wind } from '../outings/conditions';

type Hourly = Record<string, (number | null)[]> & { time: string[] };

const DAY = 86_400_000;
const day = (t: number) => new Date(t).toISOString().slice(0, 10);
/** Al servicio meteorológico solo se le manda la zona de ~5 km, nunca el punto exacto. */
const coarse = (v: number) => (Math.floor(v / 0.05) * 0.05 + 0.025).toFixed(3);

const zone = (at: LatLng, t: number) => ({ latitude: coarse(at.lat), longitude: coarse(at.lng), start_date: day(t - DAY / 2), end_date: day(t + DAY / 2) });
const hourOf = (t: number) => new Date(Math.round(t / 3_600_000) * 3_600_000).toISOString().slice(0, 16);

async function hourly(url: string, params: Record<string, string>): Promise<Hourly> {
  const res = await fetch(`${url}?${new URLSearchParams({ ...params, timezone: 'GMT' })}`);
  if (!res.ok) throw new Error(`weather ${res.status}`);
  return ((await res.json()) as { hourly: Hourly }).hourly;
}

function skyOf(code: number, cloud: number, isDay: boolean): Sky {
  if (code === 45 || code === 48) return 'niebla';
  if (code >= 51) return 'lluvia';
  if (!isDay) return 'noche';
  return cloud < 30 ? 'sol' : cloud < 80 ? 'nubes' : 'cubierto';
}

function windOf(kmh: number, deg: number): Wind {
  if (kmh < 8) return 'calma';
  if (deg >= 45 && deg < 135) return 'levante';
  if (deg >= 135 && deg < 225) return 'sur';
  if (deg >= 225 && deg < 315) return 'poniente';
  return 'norte';
}

const waterOf = (wave: number): Water => (wave < 0.25 ? 'plato' : wave < 0.75 ? 'rizada' : wave < 1.75 ? 'movida' : 'brava');

/** Marea a partir del nivel del mar por horas. Sin apenas carrera (Mediterráneo) no se dice nada. */
export function tideOf(level: (number | null)[], i: number): Tide | undefined {
  const around = level.slice(Math.max(0, i - 7), i + 8).filter((v): v is number => v !== null);
  const [a, b, c] = [level[i - 1], level[i], level[i + 1]];
  if (a == null || b == null || c == null || around.length < 10) return undefined;
  const max = Math.max(...around);
  const min = Math.min(...around);
  const range = max - min;
  if (range < 0.5) return undefined;
  if (max - b < range * 0.07) return 'pleamar';
  if (b - min < range * 0.07) return 'bajamar';
  return c > a ? 'subiendo' : 'bajando';
}

/** Marea en una zona a una hora. Vacía si no hay datos o casi no hay carrera. */
export async function fetchTide(at: LatLng, iso: string): Promise<Tide | null> {
  const t = new Date(iso).getTime();
  const m = await hourly('https://marine-api.open-meteo.com/v1/marine', { ...zone(at, t), hourly: 'sea_level_height_msl' });
  const i = m.time.indexOf(hourOf(t));
  return i < 0 ? null : (tideOf(m.sea_level_height_msl ?? [], i) ?? null);
}

/** Tiempo que hacía en una zona y hora, traducido a las opciones de la jornada. */
export async function fetchConditions(at: LatLng, iso: string, mode: OutingMode, now = Date.now()): Promise<Conditions> {
  const t = new Date(iso).getTime();
  const base = zone(at, t);
  const old = now - t > 7 * DAY; // el histórico tarda unos días en tener los datos
  const sea = mode === 'embalse' || mode === 'rio' ? null : hourly('https://marine-api.open-meteo.com/v1/marine', { ...base, hourly: 'wave_height,sea_level_height_msl' }).catch(() => null);
  const w = await hourly(old ? 'https://archive-api.open-meteo.com/v1/archive' : 'https://api.open-meteo.com/v1/forecast', {
    ...base,
    hourly: 'temperature_2m,weather_code,cloud_cover,wind_speed_10m,wind_direction_10m,is_day',
  });
  const hour = hourOf(t);
  const i = w.time.indexOf(hour);
  if (i < 0) throw new Error('weather hour');
  if (w.temperature_2m?.[i] == null) throw new Error('weather empty');
  const v = (k: string) => w[k]?.[i] ?? null;
  const c: Conditions = {};
  const [temp, code, cloud, kmh, deg, isDay] = ['temperature_2m', 'weather_code', 'cloud_cover', 'wind_speed_10m', 'wind_direction_10m', 'is_day'].map(v);
  if (code !== null) c.sky = skyOf(code, cloud ?? 0, isDay !== 0);
  if (temp !== null) c.temp = Math.round(temp);
  if (kmh !== null && deg !== null) {
    c.wind = windOf(kmh, deg);
    c.windKmh = Math.round(kmh);
  }
  const m = await sea;
  const j = m?.time.indexOf(hour) ?? -1;
  if (m && j >= 0) {
    const wave = m.wave_height?.[j];
    if (wave != null) {
      c.water = waterOf(wave);
      c.wave = Math.round(wave * 10) / 10;
    }
    const tide = tideOf(m.sea_level_height_msl ?? [], j);
    if (tide) c.tide = tide;
  }
  return c;
}
