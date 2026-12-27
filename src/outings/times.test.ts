import { fishTime, outingRange } from './times';

test('jornada en el mismo día', () => {
  const r = outingRange('2026-11-15', '07:00', '13:00');
  expect(r).toMatchObject({ overnight: false, start: new Date(2026, 10, 15, 7), end: new Date(2026, 10, 15, 13) });
  expect(r.error).toBeUndefined();
});
test('si termina antes de empezar, es al día siguiente, también a fin de mes', () => {
  expect(outingRange('2026-12-31', '21:00', '02:00')).toMatchObject({ overnight: true, end: new Date(2027, 0, 1, 2) });
  expect(outingRange('2026-12-31', '21:00', '00:00').end).toEqual(new Date(2027, 0, 1, 0));
});
test('horas iguales o más de 18 h son un error', () => {
  expect(outingRange('2026-11-15', '07:00', '07:00').error).toMatch(/igual/);
  expect(outingRange('2026-11-15', '10:00', '09:00').error).toMatch(/18 horas/);
  expect(outingRange('2026-11-15', '13:00', '07:00').error).toBeUndefined();
});
test('la hora del pez cae en el día que toca', () => {
  const night = outingRange('2026-11-15', '21:00', '02:00');
  expect(fishTime(night, '2026-11-15', '23:30')).toEqual(new Date(2026, 10, 15, 23, 30));
  expect(fishTime(night, '2026-11-15', '01:10')).toEqual(new Date(2026, 10, 16, 1, 10));
  expect(fishTime(night, '2026-11-15', '02:15')).toEqual(new Date(2026, 10, 16, 2, 15));
  expect(fishTime(night, '2026-11-15', '20:50')).toEqual(new Date(2026, 10, 15, 20, 50));
  expect(fishTime(night, '2026-11-15', '')).toEqual(night.start);
  const day = outingRange('2026-11-15', '09:00', '13:00');
  expect(fishTime(day, '2026-11-15', '08:50')).toEqual(new Date(2026, 10, 15, 8, 50));
});
