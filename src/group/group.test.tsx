import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import * as api from '../data/api';
import { asMember, backend, makeCatch, makeOuting, resetBackend } from '../test/mockBackend';
import { renderApp } from '../test/renderApp';
import { fetchConditions } from '../weather/openMeteo';

vi.mock('../data/supabase', async () => {
  const { authMock } = await import('../test/mockBackend');
  return { supabase: { auth: authMock }, supabaseConfigured: true };
});
vi.mock('../data/api', async () => (await import('../test/mockBackend')).apiMock());
vi.mock('../weather/openMeteo', () => ({ fetchConditions: vi.fn(async () => ({ sky: 'nubes', temp: 18, wind: 'levante', windKmh: 24 })) }));
vi.mock('../catches/useGeolocation', () => ({ useGeolocation: () => { const request = GEO; return { request }; } }));
const GEO = vi.hoisted(() => async () => ({ lat: 36.28, lng: -6.09 }));
vi.mock('../map/MapView', () => ({ MapView: ({ pins }: { pins: { id: string; label: string; area?: number }[] }) => <ul aria-label="pins">{pins.map((p) => <li key={p.id}>{p.label} {p.area ? 'zona' : 'punto'}</li>)}</ul> }));

beforeEach(() => {
  resetBackend();
  vi.clearAllMocks();
  asMember();
  backend.profiles = [backend.profile!, { id: 'u2', displayName: 'Pepe', avatarPath: null }];
});

describe('novedades', () => {
  test('lo último primero, con especie nueva, récord y jornadas en blanco', async () => {
    backend.outings = [makeOuting({ id: 'o1', placeName: 'Conil' }), makeOuting({ id: 'o2', ownerId: 'u2', placeName: 'Bornos', endedAt: '2026-01-05T12:00:00Z', startedAt: '2026-01-05T08:00:00Z', createdAt: '2026-01-05T08:00:00Z' })];
    backend.catches = [
      makeCatch({ userId: 'u2', speciesId: 'dorada', weightG: 900, caughtAt: '2026-01-01T08:00:00Z', createdAt: '2026-01-01T08:00:00Z' }),
      makeCatch({ userId: 'u2', speciesId: 'dorada', weightG: 2000, caughtAt: '2026-01-03T08:00:00Z', createdAt: '2026-01-03T08:00:00Z' }),
    ];
    renderApp('/grupo');
    const items = await screen.findAllByTestId('feed-item');
    expect(items).toHaveLength(3);
    expect(items[0]).toHaveTextContent('Pepe volvió en blanco de Bornos');
    expect(items[1]).toHaveTextContent('2 kg');
    expect(items[1]).toHaveTextContent('Récord personal');
    expect(items[1]).toHaveTextContent('en Conil');
    expect(items[2]).toHaveTextContent('Especie nueva');
  });
  test('reaccionar se ve al momento, se cambia y se deshace si falla', async () => {
    backend.catches = [makeCatch({ id: 'cx', userId: 'u2' })];
    backend.reactions = [{ catchId: 'cx', userId: 'u2', kind: 'fuego' }];
    renderApp('/grupo');
    const fire = await screen.findByRole('button', { name: 'Vaya bicho: Pepe' });
    await userEvent.click(fire);
    expect(api.setReaction).toHaveBeenCalledWith('cx', 'u1', 'fuego');
    expect(fire).toHaveAttribute('aria-pressed', 'true');
    vi.mocked(api.setReaction).mockRejectedValueOnce(new Error('x'));
    await userEvent.click(fire);
    expect(await screen.findByRole('alert')).toHaveTextContent('reacción');
    expect(fire).toHaveAttribute('aria-pressed', 'true');
  });
});

describe('comentarios', () => {
  test('si falla el envío no se pierde lo escrito y el reintento usa el mismo id', async () => {
    backend.catches = [makeCatch({ id: 'cx', userId: 'u2' })];
    vi.mocked(api.addComment).mockRejectedValueOnce(new Error('network'));
    renderApp('/captura/cx');
    const input = await screen.findByLabelText('Escribe un comentario');
    await userEvent.type(input, 'Vaya pieza');
    await userEvent.click(screen.getByRole('button', { name: 'Enviar' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('sigue escrito');
    expect(input).toHaveValue('Vaya pieza');
    await userEvent.click(screen.getByRole('button', { name: 'Enviar' }));
    expect(await screen.findByText('Vaya pieza')).toBeInTheDocument();
    const calls = vi.mocked(api.addComment).mock.calls;
    expect(calls[0][0].id).toBe(calls[1][0].id);
  });
  test('solo se borran los propios o los de tu captura', async () => {
    backend.catches = [makeCatch({ id: 'cx', userId: 'u2' })];
    backend.comments = [{ id: 'k1', catchId: 'cx', userId: 'u2', body: 'De Pepe', createdAt: '2026-01-01T00:00:00Z' }, { id: 'k2', catchId: 'cx', userId: 'u1', body: 'Mío', createdAt: '2026-01-01T00:00:00Z' }];
    renderApp('/captura/cx');
    expect(await screen.findByRole('button', { name: /Borrar.*Mío/ })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Borrar.*De Pepe/ })).toBeNull();
  });
});

test('el tiempo se rellena solo y lo que corriges manda', async () => {
  renderApp('/cuaderno');
  await userEvent.click(await screen.findByRole('button', { name: 'Empezar jornada' }));
  await userEvent.click(screen.getByRole('button', { name: 'Lluvia' }));
  await waitFor(() => expect(screen.getByRole('button', { name: 'Levante' })).toHaveAttribute('aria-pressed', 'true'), { timeout: 2000 });
  expect(screen.getByRole('button', { name: 'Lluvia' })).toHaveAttribute('aria-pressed', 'true');
  expect(fetchConditions).toHaveBeenCalledTimes(1);
  await userEvent.click(screen.getByRole('button', { name: 'Empezar' }));
  await waitFor(() => expect(api.createOuting).toHaveBeenCalled());
  expect(vi.mocked(api.createOuting).mock.calls[0][0].conditions).toEqual({ sky: 'lluvia', temp: 18, wind: 'levante', windKmh: 24 });
});

describe('mapa', () => {
  test('marca como visitados los sitios de mis jornadas', async () => {
    backend.outings = [makeOuting({ exact: { lat: 36.285, lng: -6.095 } }), makeOuting({ ownerId: 'u2', exact: { lat: 36.8, lng: -5.72 } })];
    renderApp('/mapa');
    await waitFor(() => expect(screen.getByTestId('spot-fontanilla')).toHaveTextContent('Visitado'));
    expect(screen.getByTestId('spot-bornos')).not.toHaveTextContent('Visitado');
  });
  test('un espigón propio sale con su nombre y no marca la playa de al lado', async () => {
    const punta = { lat: 37.167945, lng: -7.402264 }; // a 3 km de Isla Canela
    backend.outings = [
      makeOuting({ placeName: 'Espigón Punta del Moral', exact: punta }),
      makeOuting({ ownerId: 'u2', companionIds: ['u1'], placeName: 'Espigón Punta del Moral', approx: { lat: 37.19, lng: -7.34 } }),
    ];
    renderApp('/mapa');
    const place = await screen.findByTestId('own-place');
    expect(place).toHaveTextContent('Espigón Punta del Moral');
    expect(place).toHaveTextContent('2 veces');
    for (const s of screen.getAllByTestId(/^spot-/)) expect(s).not.toHaveTextContent('Visitado');
  });
  test('de los demás se pinta una zona, no un punto', async () => {
    backend.catches = [makeCatch({ userId: 'u2', speciesId: 'corvina', approx: { lat: 36.3, lng: -6.1 } }), makeCatch({ userId: 'u1', speciesId: 'dorada', exact: { lat: 36.3, lng: -6.1 } })];
    renderApp('/mapa');
    await userEvent.click(await screen.findByRole('button', { name: 'Del grupo' }));
    expect(within(screen.getByRole('list', { name: 'pins' })).getByRole('listitem')).toHaveTextContent('Corvina zona');
    await userEvent.click(screen.getByRole('button', { name: 'Mis capturas' }));
    expect(within(screen.getByRole('list', { name: 'pins' })).getByRole('listitem')).toHaveTextContent('Dorada punto');
  });
  test('un sitio nuevo exige nombre y punto', async () => {
    renderApp('/mapa');
    await userEvent.click(await screen.findByRole('button', { name: 'Añadir un sitio' }));
    await userEvent.type(screen.getByLabelText('Nombre'), 'Espigón');
    await userEvent.click(screen.getByRole('button', { name: 'Guardar sitio' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Marca el sitio');
    expect(api.createSpot).not.toHaveBeenCalled();
  });
});
