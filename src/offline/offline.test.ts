import 'fake-indexeddb/auto';
import { vi } from 'vitest';

vi.mock('../data/remote');
vi.mock('../weather/openMeteo', () => ({ fetchConditions: vi.fn(async () => ({ sky: 'sol' })), fetchTide: vi.fn(async () => null) }));

import * as api from '../data/api';
import * as remote from '../data/remote';
import { rememberProfile } from '../data/session';
import type { Catch, NewCatch, NewOuting } from '../data/types';
import { clearCache, pendingItems, removeItems } from './outbox';
import { flush, retryAll } from './sync';

let online = true;
Object.defineProperty(navigator, 'onLine', { get: () => online, configurable: true });

const outing: NewOuting = { id: 'o1', startedAt: '2026-11-22T07:00:00Z', mode: 'surfcasting', companionIds: [], location: { lat: 36.3, lng: -6.1 }, shareExact: false };
const fish: NewCatch = { id: 'c1', outingId: 'o1', speciesId: 'dorada', caughtAt: '2026-11-22T08:00:00Z', shareExact: false, location: null };
const photo = new Blob(['x'], { type: 'image/jpeg' });

beforeEach(async () => {
  online = true;
  vi.resetAllMocks();
  vi.mocked(remote.listOutings).mockResolvedValue([]);
  vi.mocked(remote.listCatches).mockResolvedValue([]);
  for (const f of [remote.createOuting, remote.createCatch, remote.addCatchPhoto, remote.endOuting, remote.deleteCatch]) vi.mocked(f).mockResolvedValue(undefined);
  rememberProfile({ id: 'u1', displayName: 'Ana', avatarPath: null });
  await removeItems((await pendingItems('u1')).map((i) => i.seq!));
  await clearCache();
});

test('con cobertura se sube en el momento', async () => {
  expect(await api.createCatch(fish)).toBe('subido');
  expect(remote.createCatch).toHaveBeenCalledWith(fish);
  expect(await pendingItems('u1')).toHaveLength(0);
});

test('sin cobertura queda en el móvil, se ve en las listas y se sube en orden al volver', async () => {
  await api.listCatches();
  await api.listOutings();
  online = false;
  expect(await api.createOuting(outing)).toBe('pendiente');
  expect(await api.createCatch(fish)).toBe('pendiente');
  expect(await api.addCatchPhoto('c1', photo)).toBe('pendiente');
  await api.endOuting('o1', '2026-11-22T12:00:00Z');
  expect(remote.createCatch).not.toHaveBeenCalled();

  const seen = await api.getOuting('o1');
  expect(seen.outing).toMatchObject({ pending: true, endedAt: '2026-11-22T12:00:00Z' });
  expect(seen.catches[0]).toMatchObject({ id: 'c1', pending: true });
  expect(seen.catches[0].photoUrls).toHaveLength(1);

  online = true;
  await flush();
  const order = [remote.createOuting, remote.createCatch, remote.addCatchPhoto, remote.endOuting].map((f) => vi.mocked(f).mock.invocationCallOrder[0]);
  expect(order).toEqual([...order].sort((a, b) => a - b));
  expect(await pendingItems('u1')).toHaveLength(0);
});

test('un corte a medias no pierde ni repite: se reintenta con el mismo id', async () => {
  vi.mocked(remote.addCatchPhoto).mockRejectedValueOnce(new Error('TypeError: Failed to fetch'));
  expect(await api.addCatchPhoto('c1', photo)).toBe('pendiente');
  await flush();
  const ids = vi.mocked(remote.addCatchPhoto).mock.calls.map((c) => c[2]);
  expect(ids).toHaveLength(2);
  expect(ids[0]).toBe(ids[1]);
});

test('si el servidor lo rechaza en el momento, se dice y no se queda atascado', async () => {
  vi.mocked(remote.createCatch).mockRejectedValueOnce(new Error('protected_species'));
  await expect(api.createCatch(fish)).rejects.toThrow('protected_species');
  expect(await pendingItems('u1')).toHaveLength(0);
});

test('algo rechazado más tarde queda marcado sin bloquear al resto', async () => {
  online = false;
  await api.createCatch(fish);
  await api.createCatch({ ...fish, id: 'c2' });
  online = true;
  vi.mocked(remote.createCatch).mockRejectedValueOnce(new Error('violates foreign key'));
  await flush();
  const left = await pendingItems('u1');
  expect(left.map((i) => i.id)).toEqual(['c1']);
  expect(left[0].error).toMatch(/foreign key/);
  await retryAll();
  expect(await pendingItems('u1')).toHaveLength(0);
});

test('lo leído se recuerda sin cobertura', async () => {
  vi.mocked(remote.listCatches).mockResolvedValue([{ id: 'x', userId: 'u2', outingId: 'z', caughtAt: '2026-01-01T00:00:00Z', photoUrls: [], photoPaths: [] } as unknown as Catch]);
  await api.listCatches();
  online = false;
  expect((await api.listCatches({ userId: 'u2' })).map((c) => c.id)).toEqual(['x']);
});

test('lo pendiente se puede corregir y borrar en el móvil', async () => {
  online = false;
  await api.createCatch(fish);
  await api.addCatchPhoto('c1', photo);
  await api.updateCatch('c1', { speciesId: 'sargo', shareExact: false, weightG: 500 });
  expect((await pendingItems('u1'))[0]).toMatchObject({ catch: { speciesId: 'sargo', weightG: 500, outingId: 'o1' } });
  // El punto en el mapa se cambia en el móvil y no se pierde al editar otra cosa.
  await api.setCatchLocation('c1', { lat: 37, lng: -7 });
  await api.updateCatch('c1', { speciesId: 'sargo', shareExact: false });
  expect((await pendingItems('u1'))[0]).toMatchObject({ catch: { location: { lat: 37, lng: -7 } } });
  await api.deleteCatch('c1');
  expect(await pendingItems('u1')).toHaveLength(0);
  expect(remote.deleteCatch).not.toHaveBeenCalled();
});

test('el tiempo de una jornada sin cobertura se completa al subirla', async () => {
  const { fetchConditions } = await import('../weather/openMeteo');
  vi.mocked(fetchConditions).mockResolvedValue({ sky: 'nubes', temp: 15 });
  online = false;
  await api.createOuting(outing);
  online = true;
  await flush();
  expect(vi.mocked(remote.createOuting).mock.calls[0][0].conditions).toEqual({ sky: 'nubes', temp: 15 });
});

test('lo pendiente de una persona no se sube con la cuenta de otra', async () => {
  online = false;
  await api.createCatch(fish);
  online = true;
  rememberProfile({ id: 'u2', displayName: 'Pepe', avatarPath: null });
  await flush();
  expect(remote.createCatch).not.toHaveBeenCalled();
});

describe('la marea de cada captura', () => {
  const at = { lat: 36.3, lng: -6.1 };
  test('se consulta al subirla, también si se guardó sin cobertura', async () => {
    const { fetchTide } = await import('../weather/openMeteo');
    vi.mocked(fetchTide).mockResolvedValue('subiendo');
    online = false;
    await api.createCatch({ ...fish, tideAt: at });
    expect(fetchTide).not.toHaveBeenCalled();
    online = true;
    await flush();
    expect(fetchTide).toHaveBeenCalledWith(at, fish.caughtAt);
    expect(vi.mocked(remote.createCatch).mock.calls[0][0]).toMatchObject({ id: 'c1', tide: 'subiendo' });
  });

  test('si falla la consulta, la captura se sube igual', async () => {
    const { fetchTide } = await import('../weather/openMeteo');
    vi.mocked(fetchTide).mockRejectedValue(new Error('Failed to fetch'));
    expect(await api.createCatch({ ...fish, tideAt: at })).toBe('subido');
    expect(vi.mocked(remote.createCatch).mock.calls[0][0].tide).toBeUndefined();
  });

  test('al cambiar la hora se recalcula, y si no se puede se vacía', async () => {
    const { fetchTide } = await import('../weather/openMeteo');
    vi.mocked(remote.listCatches).mockResolvedValue([{ id: 'x', userId: 'u1', outingId: 'o1', caughtAt: fish.caughtAt, exact: at, approx: null, tide: 'subiendo', photoUrls: [], photoPaths: [] } as unknown as Catch]);
    vi.mocked(remote.listOutings).mockResolvedValue([{ id: 'o1', ownerId: 'u1', mode: 'spinning', startedAt: outing.startedAt, companionIds: [] } as never]);
    vi.mocked(fetchTide).mockResolvedValueOnce('bajando').mockRejectedValueOnce(new Error('timeout'));
    const patch = { speciesId: 'dorada', shareExact: false };
    await api.updateCatch('x', { ...patch, caughtAt: '2026-11-22T15:00:00Z' });
    expect(remote.updateCatch).toHaveBeenLastCalledWith('x', expect.objectContaining({ tide: 'bajando' }));
    await api.updateCatch('x', { ...patch, caughtAt: '2026-11-22T16:00:00Z' });
    expect(remote.updateCatch).toHaveBeenLastCalledWith('x', expect.objectContaining({ tide: null }));
    // Al mover solo el punto, un fallo no borra la marea que ya había.
    vi.mocked(fetchTide).mockResolvedValueOnce('pleamar').mockRejectedValueOnce(new Error('timeout'));
    const moved = { lat: 37, lng: -7 };
    await api.updateCatch('x', { ...patch, location: moved });
    expect(fetchTide).toHaveBeenLastCalledWith(moved, fish.caughtAt);
    expect(remote.updateCatch).toHaveBeenLastCalledWith('x', expect.objectContaining({ tide: 'pleamar' }));
    await api.updateCatch('x', { ...patch, location: moved });
    expect(vi.mocked(remote.updateCatch).mock.lastCall![1].tide).toBeUndefined();
    await api.updateCatch('x', patch);
    expect(remote.updateCatch).toHaveBeenLastCalledWith('x', patch);
  });
});
