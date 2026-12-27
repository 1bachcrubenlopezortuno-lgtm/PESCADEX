import { vi } from 'vitest';
import { conditionLabels, parseConditions } from '../outings/conditions';
import { moonLabel } from './moon';
import { fetchConditions, fetchTide, tideOf } from './openMeteo';

afterEach(() => vi.unstubAllGlobals());

const hours = Array.from({ length: 48 }, (_, i) => new Date(Date.UTC(2026, 10, 22, i)).toISOString().slice(0, 16));
const fill = (v: number) => hours.map(() => v);

function stub(over: Record<string, number[]> = {}, marineOk = true) {
  const f = vi.fn(async (url: string) => {
    const marine = url.includes('marine');
    if (marine && !marineOk) return { ok: false, status: 400 };
    const hourly = marine
      ? { time: hours, wave_height: fill(1.2), sea_level_height_msl: hours.map((_, i) => 1.4 * Math.sin((i * 2 * Math.PI) / 12.4)) }
      : { time: hours, temperature_2m: fill(17.6), weather_code: fill(1), cloud_cover: fill(50), wind_speed_10m: fill(24.4), wind_direction_10m: fill(95), is_day: fill(1), ...over };
    return { ok: true, json: async () => ({ hourly }) };
  });
  vi.stubGlobal('fetch', f);
  return f;
}
const now = Date.UTC(2026, 10, 25);
const conil = { lat: 36.28412, lng: -6.09631 };

test('traduce el parte a las opciones de la jornada', async () => {
  stub();
  const c = await fetchConditions(conil, '2026-11-22T13:10:00Z', 'surfcasting', now);
  expect(c).toMatchObject({ sky: 'nubes', temp: 18, wind: 'levante', windKmh: 24, water: 'movida', wave: 1.2 });
  expect(c.tide).toBe('subiendo');
  expect(conditionLabels(c)).toContain('Viento de levante, 24 km/h');
});
test('manda la zona, no el punto exacto, y usa el histórico para fechas viejas', async () => {
  const f = stub();
  await fetchConditions(conil, '2026-11-22T13:10:00Z', 'embalse', Date.UTC(2027, 5, 1));
  expect(f).toHaveBeenCalledTimes(1);
  const url = String(f.mock.calls[0][0]);
  expect(url).toContain('archive-api');
  expect(url).toContain('latitude=36.275');
  expect(url).not.toContain('36.284');
});
test('sin datos de mar sigue dando cielo y viento', async () => {
  stub({ weather_code: fill(61), wind_speed_10m: fill(3) }, false);
  const c = await fetchConditions(conil, '2026-11-22T13:00:00Z', 'barco', now);
  expect(c).toMatchObject({ sky: 'lluvia', wind: 'calma' });
  expect(c.water).toBeUndefined();
});
test('la marea de un pez es la de su hora y solo manda la zona', async () => {
  const f = stub();
  expect(await fetchTide(conil, '2026-11-22T13:10:00Z')).toBe('subiendo');
  expect(await fetchTide(conil, '2026-11-22T19:10:00Z')).toBe('bajando');
  const url = String(f.mock.calls[0][0]);
  expect(url).toContain('latitude=36.275');
  expect(url).not.toContain('36.284');
});
test('sin carrera de marea no se inventa', () => {
  expect(tideOf(hours.map((_, i) => 0.1 * Math.sin(i)), 12)).toBeUndefined();
});
test('la columna JSON se limpia al leerla', () => {
  expect(parseConditions({ sky: 'sol', temp: 20, wave: '3', otra: 1 })).toEqual({ sky: 'sol', temp: 20 });
});
test('fases de la luna conocidas', () => {
  expect(moonLabel('2025-03-14T07:00:00Z')).toBe('Luna llena'); // eclipse total de luna
  expect(moonLabel('2024-04-08T18:00:00Z')).toBe('Luna nueva'); // eclipse total de sol
});
