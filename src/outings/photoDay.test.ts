import type { PhotoInfo } from '../data/photoInfo';
import { pickDay } from './photoDay';

const at = (d: number, h: number, m = 0) => new Date(2026, 11, d, h, m);
const p = (takenAt: Date | null): PhotoInfo => ({ file: new File([], 'f.jpg'), takenAt, at: null });
const times = (r: { kept: PhotoInfo[] }) => r.kept.map((i) => i.takenAt);

test('ordena por hora y deja al final las que no la dicen', () => {
  const r = pickDay([p(null), p(at(26, 11)), p(at(26, 9))]);
  expect(times(r)).toEqual([at(26, 9), at(26, 11), null]);
  expect(r.dropped).toBe(0);
});
test('una noche que cruza de día es una sola jornada', () => {
  expect(pickDay([p(at(26, 22)), p(at(27, 1))])).toMatchObject({ dropped: 0 });
});
test('se queda el día con más fotos y, a igualdad, el más reciente', () => {
  expect(pickDay([p(at(20, 9)), p(at(20, 10)), p(at(26, 9))])).toMatchObject({ dropped: 1 });
  expect(times(pickDay([p(at(20, 9)), p(at(26, 9))]))).toEqual([at(26, 9)]);
});
test('con peces ya puestos solo entran fotos de esa jornada', () => {
  const r = pickDay([p(at(20, 9)), p(at(20, 10)), p(at(26, 8)), p(at(26, 12))], [at(26, 9)]);
  expect(times(r)).toEqual([at(26, 8), at(26, 12)]);
  expect(r.dropped).toBe(2);
});
test('todas sin hora', () => {
  expect(pickDay([p(null), p(null)])).toMatchObject({ dropped: 0, kept: [{ takenAt: null }, { takenAt: null }] });
});
