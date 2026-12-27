import { fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import * as api from '../data/api';
import { asMember, backend, makeCatch, makeOuting, resetBackend } from '../test/mockBackend';
import { renderApp } from '../test/renderApp';

vi.mock('../data/supabase', async () => {
  const { authMock } = await import('../test/mockBackend');
  return { supabase: { auth: authMock }, supabaseConfigured: true };
});
vi.mock('../data/api', async () => (await import('../test/mockBackend')).apiMock());
vi.mock('./useGeolocation', () => ({ useGeolocation: () => ({ request: async () => null }) }));

beforeEach(() => {
  resetBackend();
  vi.clearAllMocks();
  asMember();
  backend.profiles = [backend.profile!, { id: 'u2', displayName: 'Pepe', avatarPath: null }];
});

test('desde la jornada se abre la edición de tus peces, no la de los de otros', async () => {
  backend.outings = [makeOuting({ id: 'o1', companionIds: ['u2'], endedAt: new Date().toISOString() })];
  backend.catches = [makeCatch({ id: 'c-mia', speciesId: 'dorada' }), makeCatch({ id: 'c-pepe', speciesId: 'sargo', userId: 'u2' })];
  renderApp('/jornada/o1');
  const edit = await screen.findAllByRole('link', { name: /^Editar / });
  expect(edit).toHaveLength(1);
  await userEvent.click(edit[0]);
  expect(await screen.findByRole('heading', { name: 'Editar captura' })).toBeInTheDocument();
});

test('?editar no abre el formulario en la captura de otro', async () => {
  backend.outings = [makeOuting({ id: 'o1' })];
  backend.catches = [makeCatch({ id: 'c-pepe', userId: 'u2' })];
  renderApp('/captura/c-pepe?editar');
  await screen.findByRole('heading', { level: 1 });
  expect(screen.queryByRole('heading', { name: 'Editar captura' })).toBeNull();
});

test('se cambian peso y fecha, y una fecha futura se rechaza', async () => {
  backend.catches = [makeCatch({ id: 'c1' })];
  renderApp('/captura/c1?editar');
  const when = await screen.findByLabelText('Día y hora');
  fireEvent.change(when, { target: { value: '2099-01-01T10:00' } });
  await userEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));
  expect(await screen.findByText('Esa fecha todavía no ha llegado.')).toBeInTheDocument();
  expect(api.updateCatch).not.toHaveBeenCalled();

  fireEvent.change(when, { target: { value: '2025-06-01T10:00' } });
  await userEvent.type(screen.getByLabelText(/^Peso/), '1500');
  await userEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));
  expect(api.updateCatch).toHaveBeenCalledWith('c1', expect.objectContaining({ weightG: 1500, caughtAt: new Date('2025-06-01T10:00').toISOString() }));
});

test('una foto se quita tras confirmar', async () => {
  backend.catches = [makeCatch({ id: 'c1', photoPaths: ['u1/c1/p.jpg'] })];
  renderApp('/captura/c1?editar');
  await userEvent.click(await screen.findByRole('button', { name: 'Eliminar foto 1' }));
  expect(api.deleteCatchPhoto).not.toHaveBeenCalled();
  await userEvent.click(screen.getByRole('button', { name: 'Sí, eliminar' }));
  await waitFor(() => expect(api.deleteCatchPhoto).toHaveBeenCalledWith('c1', 'u1/c1/p.jpg'));
});
