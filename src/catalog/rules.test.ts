import { SPECIES, SPECIES_BY_ID } from './catalog';
import { RULES, catchFate } from './rules';

test('toda especie que se puede registrar tiene normativa, y ninguna sobra', () => {
  expect(Object.keys(RULES).sort()).toEqual(SPECIES.filter((s) => s.legal !== 'protegida').map((s) => s.id).sort());
});

// Copiadas de «Tallas mínimas 2026» (Junta de Andalucía, abril de 2026): [golfo, mediterráneo].
test.each([
  ['dorada', '19 cm', '20 cm'], ['lubina', '36 cm', '25 cm'], ['sargo', undefined, '23 cm'], ['sargo-picudo', undefined, '18 cm'],
  ['sargo-breado', undefined, '15 cm'], ['mojarra', undefined, '18 cm'], ['raspallon', undefined, '12 cm'], ['herrera', undefined, '20 cm'],
  ['salema', '15 cm', '15 cm'], ['boga', '11 cm', '11 cm'], ['chopa', '23 cm', undefined], ['breca', undefined, '15 cm'],
  ['aligote', undefined, '17 cm'], ['pargo', '15 cm', '18 cm'], ['lenguado', '24 cm', '20 cm'], ['salmonete', '15 cm', '11 cm'],
  ['mero', undefined, '45 cm'], ['congrio', '58 cm', undefined], ['caballa', '20 cm', '18 cm'], ['jurel', '15 cm', '15 cm'],
  ['aguja', '25 cm', '25 cm'], ['lisas', '20 cm', '16 cm'],
])('talla de %s', (id, golfo, med) => {
  expect([RULES[id].golfo, RULES[id].med]).toEqual([golfo, med]);
});

test('no se recomiendan meses en veda', () => {
  const closed: Record<string, number[]> = { 'barbo-gitano': [3, 4, 5, 6], 'barbo-comizo': [3, 4, 5, 6], 'boga-guadiana': [2, 3, 4], 'trucha-comun': [1, 2, 3, 4, 11, 12] };
  for (const [id, months] of Object.entries(closed)) expect(SPECIES.find((s) => s.id === id)!.bestMonths.filter((m) => months.includes(m)), id).toEqual([]);
});

test('lo prohibido y lo de captura y suelta se libera; las invasoras no vuelven al agua', () => {
  for (const s of SPECIES.filter((x) => x.legal === 'protegida')) expect(catchFate(s), s.id).toBe('liberado');
  for (const id of ['barbo-gitano', 'trucha-comun', 'atun-rojo']) expect(catchFate(SPECIES_BY_ID[id]), id).toBe('liberado');
  for (const id of ['siluro', 'lucioperca', 'alburno', 'pez-gato', 'pez-sol', 'gambusia']) expect(catchFate(SPECIES_BY_ID[id]), id).toBe('retirado');
  for (const id of ['dorada', 'lubina', 'gobio', 'carpa']) expect(catchFate(SPECIES_BY_ID[id]), id).toBeNull();
});
