import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import * as api from '../data/api';
import type { Rod } from '../data/types';
import { asMember, backend, makeCatch, makeOuting, resetBackend } from '../test/mockBackend';
import { renderApp } from '../test/renderApp';

vi.mock('../data/supabase', async () => {
  const { authMock } = await import('../test/mockBackend');
  return { supabase: { auth: authMock }, supabaseConfigured: true };
});
vi.mock('../data/api', async () => (await import('../test/mockBackend')).apiMock());
vi.mock('../catches/useGeolocation', () => ({ useGeolocation: () => ({ request: GEO }) }));
const GEO = vi.hoisted(() => async () => null);

const rod = (id: string, name: string, over: Partial<Rod> = {}): Rod => ({ id, name, rod: '', reel: '', action: '', line: '', leader: '', extras: '', ...over });
const SPIN = 'Spinning: caña Caperlan 2,70, carrete 3000';

beforeEach(() => {
  resetBackend();
  vi.clearAllMocks();
  asMember();
  backend.profiles = [backend.profile!, { id: 'u2', displayName: 'Pepe', avatarPath: null }];
  backend.rods = [rod('r1', 'Spinning', { rod: 'Caperlan 2,70', reel: '3000' }), rod('r2', 'Surf')];
});

test('en la jornada se añaden una o varias cañas guardadas', async () => {
  renderApp('/cuaderno');
  await userEvent.click(await screen.findByRole('button', { name: 'Empezar jornada' }));
  const mine = await screen.findByRole('group', { name: 'Tus cañas' });
  await userEvent.click(within(mine).getByRole('button', { name: 'Spinning' }));
  await userEvent.click(within(mine).getByRole('button', { name: 'Surf' }));
  expect(screen.getByLabelText('Equipo')).toHaveValue(`${SPIN}\nSurf`);
  await userEvent.click(within(mine).getByRole('button', { name: 'Surf' }));
  await userEvent.click(screen.getByRole('button', { name: 'Empezar' }));
  await waitFor(() => expect(api.createOuting).toHaveBeenCalledWith(expect.objectContaining({ gear: SPIN })));
});

test('una caña nueva se guarda sin salir de la jornada y queda elegida', async () => {
  renderApp('/cuaderno');
  await userEvent.click(await screen.findByRole('button', { name: 'Empezar jornada' }));
  await userEvent.click(screen.getByRole('button', { name: 'Guardar una caña nueva' }));
  const form = screen.getByRole('group', { name: 'Caña nueva' });
  await userEvent.click(within(form).getByRole('button', { name: 'Guardar caña' }));
  expect(within(form).getByRole('alert')).toHaveTextContent('nombre');
  await userEvent.type(within(form).getByLabelText('Nombre de la caña'), 'Ligera');
  await userEvent.type(within(form).getByLabelText('Línea'), 'Trenzado 0,10{Enter}');
  await waitFor(() => expect(api.saveRod).toHaveBeenCalledWith(expect.objectContaining({ name: 'Ligera', line: 'Trenzado 0,10' })));
  expect(api.createOuting).not.toHaveBeenCalled();
  expect(await screen.findByRole('button', { name: 'Ligera' })).toHaveAttribute('aria-pressed', 'true');
  expect(screen.getByLabelText('Equipo')).toHaveValue('Ligera: línea Trenzado 0,10');
});

test('la captura propone la caña de tu jornada, pero no la de la jornada de otro', async () => {
  backend.outings = [makeOuting({ id: 'o-mia', gear: SPIN })];
  const { unmount } = renderApp('/registrar?especie=lubina&jornada=o-mia');
  await waitFor(() => expect(screen.getByLabelText('Equipo')).toHaveValue(SPIN));
  await userEvent.clear(screen.getByLabelText('Equipo'));
  expect(screen.getByLabelText('Equipo')).toHaveValue('');
  unmount();
  backend.outings = [makeOuting({ id: 'o-pepe', ownerId: 'u2', companionIds: ['u1'], gear: SPIN })];
  renderApp('/registrar?especie=lubina&jornada=o-pepe');
  await screen.findByText(/Se añadirá a la jornada del/);
  expect(screen.getByLabelText('Equipo')).toHaveValue('');
});

test('en una jornada pasada, los peces sin equipo llevan el de la jornada', async () => {
  renderApp('/cuaderno');
  await userEvent.click(await screen.findByRole('button', { name: 'Apuntar jornada pasada' }));
  await userEvent.type(screen.getByLabelText('Día'), '2026-11-15');
  await userEvent.type(screen.getByLabelText('Desde'), '07:00');
  await userEvent.type(screen.getByLabelText('Hasta'), '13:00');
  await userEvent.click(await screen.findByRole('button', { name: 'Spinning' }));
  await userEvent.click(screen.getByRole('button', { name: 'Añadir pez' }));
  const row = screen.getByTestId('past-catch-0');
  await userEvent.type(within(row).getByLabelText('Buscar especie'), 'dora');
  await userEvent.click(within(row).getByRole('button', { name: /Dorada/ }));
  await userEvent.click(screen.getByRole('button', { name: 'Guardar jornada' }));
  await waitFor(() => expect(api.createCatch).toHaveBeenCalledWith(expect.objectContaining({ gear: SPIN })));
  expect(api.createOuting).toHaveBeenCalledWith(expect.objectContaining({ gear: SPIN }));
});

test('el equipo se ve en la jornada y no se pierde al editarla', async () => {
  backend.outings = [makeOuting({ id: 'o-g', gear: SPIN, startedAt: '2026-11-15T07:00:00Z', endedAt: '2026-11-15T12:00:00Z' })];
  backend.catches = [makeCatch({ outingId: 'o-g' })];
  renderApp('/jornada/o-g');
  expect(await screen.findByRole('list', { name: 'Tu equipo' })).toHaveTextContent('caña Caperlan 2,70, carrete 3000');
  await userEvent.click(screen.getByRole('button', { name: 'Editar jornada' }));
  await userEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));
  await waitFor(() => expect(api.updateOuting).toHaveBeenCalledWith('o-g', expect.objectContaining({ gear: SPIN })));
});

test('en tu perfil cambias y borras tus cañas; en el de otro no salen', async () => {
  const { unmount } = renderApp('/perfil');
  await userEvent.click(await screen.findByRole('button', { name: 'Cambiar Spinning' }));
  await userEvent.clear(screen.getByLabelText('Carrete'));
  await userEvent.type(screen.getByLabelText('Carrete'), '4000');
  await userEvent.click(screen.getByRole('button', { name: 'Guardar caña' }));
  await waitFor(() => expect(api.saveRod).toHaveBeenCalledWith(expect.objectContaining({ id: 'r1', reel: '4000' })));
  await userEvent.click(await screen.findByRole('button', { name: 'Eliminar Surf' }));
  await userEvent.click(screen.getByRole('button', { name: 'Sí, eliminar' }));
  await waitFor(() => expect(screen.getAllByTestId('rod')).toHaveLength(1));
  unmount();
  renderApp('/perfil/u2');
  await screen.findByRole('heading', { name: 'Pepe' });
  expect(screen.queryByText('Mis cañas')).toBeNull();
});
